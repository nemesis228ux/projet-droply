import json
import logging
import re
import subprocess
import sys
from pathlib import Path
from threading import BoundedSemaphore

from app.common.app_result import GenericAppResult
from app.common.utils.content_link_validation import (
    ContentSource,
    classify_content_link,
)
from app.integrations.youtube_network import _validate_youtube_url
from app.integrations.youtube_options_models import (
    MAX_CONTENT_DURATION_SECONDS,
    MAX_CONTENT_SIZE_BYTES,
    MAX_FORMAT_OPTIONS,
    YoutubeFormatOption,
    YoutubeOptions,
    YoutubeOptionsIssue,
    is_safe_thumbnail_url,
)

logger = logging.getLogger(__name__)

_ANALYSIS_TIMEOUT_SECONDS = 25
_ANALYSIS_CONCURRENCY = BoundedSemaphore(1)
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_SAFE_DIAGNOSTIC_CODE = re.compile(r"[A-Za-z][A-Za-z0-9_.-]{0,299}")


def get_youtube_options(
    url: str,
) -> GenericAppResult[YoutubeOptions, YoutubeOptionsIssue]:
    classification = classify_content_link(url)
    if classification.is_error() or classification.data != ContentSource.YOUTUBE:
        return GenericAppResult.failure(YoutubeOptionsIssue.CONTENT_UNAVAILABLE)

    try:
        _validate_youtube_url(url)
    except ValueError:
        return GenericAppResult.failure(YoutubeOptionsIssue.CONTENT_UNAVAILABLE)

    if not _ANALYSIS_CONCURRENCY.acquire(blocking=False):
        return GenericAppResult.failure(YoutubeOptionsIssue.CONCURRENCY_LIMIT)

    try:
        result = _analyze_youtube(url)
        if isinstance(result, YoutubeOptionsIssue):
            return GenericAppResult.failure(result)
        return GenericAppResult.success(result)
    finally:
        _ANALYSIS_CONCURRENCY.release()


def _analyze_youtube(url: str) -> YoutubeOptions | YoutubeOptionsIssue:
    output = _run_worker(url)
    if isinstance(output, YoutubeOptionsIssue):
        return output
    payload = _parse_worker_output(output)
    if isinstance(payload, YoutubeOptionsIssue):
        return payload
    return _parse_options(payload)


def _run_worker(url: str) -> str | YoutubeOptionsIssue:
    try:
        completed = subprocess.run(
            [sys.executable, "-m", "app.integrations.youtube_options_worker"],
            input=json.dumps({"url": url}), text=True,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=_ANALYSIS_TIMEOUT_SECONDS, cwd=_BACKEND_ROOT, check=False,
        )
    except subprocess.TimeoutExpired:
        return YoutubeOptionsIssue.ANALYSIS_TIMEOUT
    except OSError as error:
        logger.exception(
            "YouTube analysis process could not start: %s", type(error).__name__
        )
        return YoutubeOptionsIssue.INTERNAL_ERROR
    if completed.returncode != 0:
        logger.error(
            "YouTube analysis process failed with exit code %s", completed.returncode
        )
        return YoutubeOptionsIssue.INTERNAL_ERROR
    if not isinstance(completed.stdout, str) or len(completed.stdout) > 128 * 1024:
        logger.error("YouTube analysis process returned oversized output")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    return completed.stdout


def _parse_worker_output(output: str) -> dict | YoutubeOptionsIssue:
    try:
        payload = json.loads(output)
    except json.JSONDecodeError:
        logger.error("YouTube analysis process returned invalid output")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    if not isinstance(payload, dict) or payload.get("success") is not True:
        issue = payload.get("issue") if isinstance(payload, dict) else None
        if issue == YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value:
            diagnostic_code = (
                payload.get("diagnostic_code")
                if isinstance(payload, dict)
                else None
            )
            if (
                isinstance(diagnostic_code, str)
                and _SAFE_DIAGNOSTIC_CODE.fullmatch(diagnostic_code)
            ):
                logger.warning(
                    "YouTube metadata extraction failed (%s)",
                    diagnostic_code,
                )
            else:
                logger.warning(
                    "YouTube metadata extraction failed without a safe diagnostic code"
                )
        return _worker_issue(issue)
    return payload


def _worker_issue(issue: object) -> YoutubeOptionsIssue:
    if issue == YoutubeOptionsIssue.CONTENT_TOO_LONG.value:
        return YoutubeOptionsIssue.CONTENT_TOO_LONG
    if issue == YoutubeOptionsIssue.CONTENT_TOO_LARGE.value:
        return YoutubeOptionsIssue.CONTENT_TOO_LARGE
    return YoutubeOptionsIssue.CONTENT_UNAVAILABLE


def _parse_options(payload: dict) -> YoutubeOptions | YoutubeOptionsIssue:
    data = payload.get("data")
    if not isinstance(data, dict):
        logger.error("YouTube analysis process returned an invalid result")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    raw_formats = data.get("formats")
    title = data.get("title")
    thumbnail_url = data.get("thumbnail_url")
    duration = data.get("duration_seconds")
    max_size = data.get("max_estimated_size_bytes")
    if not _valid_raw_data(
        raw_formats,
        title,
        thumbnail_url,
        duration,
        max_size,
    ):
        logger.error("YouTube analysis process returned no formats")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    try:
        options = YoutubeOptions(
            title=title, duration_seconds=duration,
            max_estimated_size_bytes=max_size,
            formats=tuple(YoutubeFormatOption(**item) for item in raw_formats),
            thumbnail_url=thumbnail_url,
        )
    except (KeyError, TypeError, ValueError):
        logger.error("YouTube analysis process returned malformed options")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    if not _valid_options(options):
        logger.error("YouTube analysis process returned invalid option bounds")
        return YoutubeOptionsIssue.INTERNAL_ERROR
    return options


def _valid_raw_data(
    raw_formats: object,
    title: object,
    thumbnail_url: object,
    duration: object,
    max_size: object,
) -> bool:
    return (
        isinstance(raw_formats, list) and bool(raw_formats)
        and isinstance(title, str)
        and is_safe_thumbnail_url(thumbnail_url)
        and (duration is None or type(duration) is int)
        and type(max_size) is int
    )


def _valid_options(options: YoutubeOptions) -> bool:
    return (
        bool(options.title) and len(options.title) <= 200
        and is_safe_thumbnail_url(options.thumbnail_url)
        and 1 <= len(options.formats) <= MAX_FORMAT_OPTIONS
        and options.max_estimated_size_bytes == MAX_CONTENT_SIZE_BYTES
        and _valid_duration(options.duration_seconds)
        and all(_valid_format(option) for option in options.formats)
    )


def _valid_duration(duration: int | None) -> bool:
    return duration is None or 0 <= duration <= MAX_CONTENT_DURATION_SECONDS


def _valid_format(option: YoutubeFormatOption) -> bool:
    return (
        isinstance(option.format_id, str)
        and re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", option.format_id) is not None
        and isinstance(option.extension, str)
        and option.extension in {"mp4", "webm", "m4a", "3gp"}
        and (option.resolution is None or isinstance(option.resolution, str))
        and _valid_size(option.file_size_estimate_bytes)
        and type(option.has_video) is bool and type(option.has_audio) is bool
    )


def _valid_size(size: int | None) -> bool:
    return size is None or (type(size) is int and size >= 1)

