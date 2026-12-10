import json
import logging
import re
import subprocess
import sys
import tempfile
import unicodedata
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from threading import BoundedSemaphore, Lock

from app.common.app_result import GenericAppResult
from app.common.utils.content_link_validation import (
    ContentSource,
    classify_content_link,
)
from app.integrations.youtube_network import _validate_youtube_url
from app.integrations.youtube_options_models import (
    MAX_CONTENT_SIZE_BYTES,
    MAX_DOWNLOAD_TIMEOUT_SECONDS,
    YoutubeDownloadIssue,
)

logger = logging.getLogger(__name__)

_DOWNLOAD_CONCURRENCY = BoundedSemaphore(1)
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_SUPPORTED_OUTPUT_EXTENSIONS = {"mp4", "webm", "mkv", "m4a", "3gp"}
_MEDIA_TYPES = {
    "3gp": "video/3gpp",
    "m4a": "audio/mp4",
    "mkv": "video/x-matroska",
    "mp4": "video/mp4",
    "webm": "video/webm",
}


@dataclass
class YoutubeDownloadArtifact:
    path: Path
    filename: str
    media_type: str
    size_bytes: int
    temporary_directory: tempfile.TemporaryDirectory
    release_concurrency: Callable[[], None] | None = field(
        default=None,
        repr=False,
    )
    _cleanup_lock: Lock = field(default_factory=Lock, repr=False)
    _cleaned: bool = field(default=False, init=False, repr=False)

    def cleanup(self) -> None:
        with self._cleanup_lock:
            if self._cleaned:
                return
            self._cleaned = True
            try:
                self.temporary_directory.cleanup()
            finally:
                if self.release_concurrency is not None:
                    self.release_concurrency()


def _safe_download_filename(title: str, extension: str) -> str:
    normalized_title = unicodedata.normalize("NFC", title)
    safe_title = "".join(
        "_" if character in '<>:"/\\|?*' else character
        for character in normalized_title
        if not unicodedata.category(character).startswith("C")
    )
    safe_title = " ".join(safe_title.split()).strip(" .")[:150]
    return f"{safe_title or 'youtube-video'}.{extension}"


def _worker_issue(issue: object) -> YoutubeDownloadIssue:
    if isinstance(issue, str) and issue in {
        YoutubeDownloadIssue.CONTENT_TOO_LONG.value,
        YoutubeDownloadIssue.CONTENT_TOO_LARGE.value,
        YoutubeDownloadIssue.FORMAT_UNAVAILABLE.value,
        YoutubeDownloadIssue.FFMPEG_UNAVAILABLE.value,
    }:
        return YoutubeDownloadIssue(issue)
    return YoutubeDownloadIssue.CONTENT_UNAVAILABLE


def _run_download_worker(
    url: str,
    format_id: str,
    output_directory: str,
) -> tuple[str, str] | YoutubeDownloadIssue:
    try:
        completed = subprocess.run(
            [
                sys.executable,
                "-m",
                "app.integrations.youtube_download_worker",
            ],
            input=json.dumps(
                {
                    "url": url,
                    "format_id": format_id,
                    "output_dir": output_directory,
                }
            ),
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=MAX_DOWNLOAD_TIMEOUT_SECONDS,
            cwd=_BACKEND_ROOT,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return YoutubeDownloadIssue.DOWNLOAD_TIMEOUT
    except OSError as error:
        logger.exception(
            "YouTube download process could not start: %s",
            type(error).__name__,
        )
        return YoutubeDownloadIssue.INTERNAL_ERROR
    except Exception as error:
        logger.exception(
            "YouTube download process failed: %s",
            type(error).__name__,
        )
        return YoutubeDownloadIssue.INTERNAL_ERROR

    if completed.returncode != 0:
        logger.exception(
            "YouTube download process failed with exit code %s",
            completed.returncode,
        )
        return YoutubeDownloadIssue.INTERNAL_ERROR
    if not isinstance(completed.stdout, str) or len(completed.stdout) > 16 * 1024:
        logger.exception("YouTube download process returned oversized output")
        return YoutubeDownloadIssue.INTERNAL_ERROR

    try:
        payload = json.loads(completed.stdout)
    except json.JSONDecodeError:
        logger.exception("YouTube download process returned invalid output")
        return YoutubeDownloadIssue.INTERNAL_ERROR
    if not isinstance(payload, dict) or payload.get("success") is not True:
        issue = payload.get("issue") if isinstance(payload, dict) else None
        return _worker_issue(issue)

    data = payload.get("data")
    filename = data.get("filename") if isinstance(data, dict) else None
    title = data.get("title") if isinstance(data, dict) else None
    if (
        not isinstance(filename, str)
        or re.fullmatch(r"droply\.[A-Za-z0-9]{2,5}", filename) is None
        or not isinstance(title, str)
        or not title
        or len(title) > 200
    ):
        logger.exception("YouTube download process returned invalid file metadata")
        return YoutubeDownloadIssue.INTERNAL_ERROR
    return filename, title


def download_youtube_video(
    url: str,
    format_id: str,
) -> GenericAppResult[YoutubeDownloadArtifact, YoutubeDownloadIssue]:
    classification = classify_content_link(url)
    if classification.is_error() or classification.data != ContentSource.YOUTUBE:
        return GenericAppResult.failure(YoutubeDownloadIssue.CONTENT_UNAVAILABLE)
    try:
        _validate_youtube_url(url)
    except ValueError:
        return GenericAppResult.failure(YoutubeDownloadIssue.CONTENT_UNAVAILABLE)
    if (
        not isinstance(format_id, str)
        or not re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", format_id)
    ):
        return GenericAppResult.failure(YoutubeDownloadIssue.FORMAT_UNAVAILABLE)
    if not _DOWNLOAD_CONCURRENCY.acquire(blocking=False):
        return GenericAppResult.failure(YoutubeDownloadIssue.CONCURRENCY_LIMIT)

    temporary_directory: tempfile.TemporaryDirectory | None = None
    keep_directory = False
    keep_concurrency = False
    try:
        try:
            temporary_directory = tempfile.TemporaryDirectory(
                prefix="droply-download-",
                ignore_cleanup_errors=True,
            )
        except OSError as error:
            logger.exception(
                "Temporary download directory could not be created: %s",
                type(error).__name__,
            )
            return GenericAppResult.failure(YoutubeDownloadIssue.INTERNAL_ERROR)

        worker_result = _run_download_worker(
            url,
            format_id,
            temporary_directory.name,
        )
        if isinstance(worker_result, YoutubeDownloadIssue):
            return GenericAppResult.failure(worker_result)

        output_filename, title = worker_result
        output_path = Path(temporary_directory.name) / output_filename
        try:
            resolved_directory = Path(temporary_directory.name).resolve(strict=True)
            resolved_path = output_path.resolve(strict=True)
            size_bytes = resolved_path.stat().st_size
        except OSError as error:
            logger.exception(
                "Downloaded file could not be verified: %s",
                type(error).__name__,
            )
            return GenericAppResult.failure(YoutubeDownloadIssue.INTERNAL_ERROR)

        extension = resolved_path.suffix.lower().lstrip(".")
        if (
            resolved_path.parent != resolved_directory
            or output_path.is_symlink()
            or not resolved_path.is_file()
            or extension not in _SUPPORTED_OUTPUT_EXTENSIONS
            or not 0 < size_bytes <= MAX_CONTENT_SIZE_BYTES
        ):
            if size_bytes > MAX_CONTENT_SIZE_BYTES:
                return GenericAppResult.failure(YoutubeDownloadIssue.CONTENT_TOO_LARGE)
            logger.exception("Downloaded file failed validation")
            return GenericAppResult.failure(YoutubeDownloadIssue.INTERNAL_ERROR)

        filename = _safe_download_filename(title, extension)
        artifact = YoutubeDownloadArtifact(
            path=resolved_path,
            filename=filename,
            media_type=_MEDIA_TYPES[extension],
            size_bytes=size_bytes,
            temporary_directory=temporary_directory,
            release_concurrency=_DOWNLOAD_CONCURRENCY.release,
        )
        keep_directory = True
        keep_concurrency = True
        return GenericAppResult.success(artifact)
    finally:
        try:
            if temporary_directory is not None and not keep_directory:
                temporary_directory.cleanup()
        finally:
            if not keep_concurrency:
                _DOWNLOAD_CONCURRENCY.release()
