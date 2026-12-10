import http.client
import ipaddress
import json
import logging
import re
import socket
import subprocess
import sys
import urllib.request
import unicodedata
from dataclasses import dataclass
from enum import Enum
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import urlsplit

from yt_dlp import YoutubeDL
from yt_dlp.networking._urllib import UrllibRH

from app.common.app_result import GenericAppResult
from app.common.utils.content_link_validation import (
    ContentSource,
    classify_content_link,
)

logger = logging.getLogger(__name__)

MAX_CONTENT_DURATION_SECONDS = 3600
MAX_CONTENT_SIZE_BYTES = 100_000_000
MAX_METADATA_RESPONSE_BYTES = 10 * 1024 * 1024
MAX_FORMAT_OPTIONS = 30
_ANALYSIS_TIMEOUT_SECONDS = 25
_ANALYSIS_CONCURRENCY = BoundedSemaphore(1)
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_YOUTUBE_OUTBOUND_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "youtubei.googleapis.com",
    "manifest.googlevideo.com",
}


class YoutubeOptionsIssue(str, Enum):
    CONTENT_UNAVAILABLE = "content_unavailable"
    CONTENT_TOO_LONG = "content_too_long"
    CONTENT_TOO_LARGE = "content_too_large"
    CONCURRENCY_LIMIT = "concurrency_limit"
    ANALYSIS_TIMEOUT = "analysis_timeout"
    INTERNAL_ERROR = "internal_error"


@dataclass(frozen=True)
class YoutubeFormatOption:
    format_id: str
    extension: str
    resolution: str | None
    file_size_estimate_bytes: int | None
    has_video: bool
    has_audio: bool


@dataclass(frozen=True)
class YoutubeOptions:
    title: str
    duration_seconds: int | None
    max_estimated_size_bytes: int
    formats: tuple[YoutubeFormatOption, ...]


class _ContentTooLargeError(Exception):
    pass


def _validate_youtube_url(url: str) -> str:
    try:
        parsed_url = urlsplit(url)
        hostname = parsed_url.hostname
        port = parsed_url.port
    except ValueError as error:
        raise ValueError("Unsupported outbound URL.") from error

    if (
        parsed_url.scheme.lower() != "https"
        or not hostname
        or parsed_url.username is not None
        or parsed_url.password is not None
        or (port is not None and port != 443)
    ):
        raise ValueError("Unsupported outbound URL.")

    try:
        normalized_host = hostname.encode("idna").decode("ascii").lower().rstrip(".")
    except UnicodeError as error:
        raise ValueError("Unsupported outbound URL.") from error

    if normalized_host not in _YOUTUBE_OUTBOUND_HOSTS:
        raise ValueError("Unsupported outbound host.")

    return normalized_host


def _resolve_public_addresses(
    host: str,
    port: int,
) -> list[tuple[int, int, int, str, tuple]]:
    addresses = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    if not addresses:
        raise OSError("No public destination address.")

    for address in addresses:
        try:
            ip = ipaddress.ip_address(address[4][0].split("%", 1)[0])
        except ValueError as error:
            raise OSError("Invalid destination address.") from error
        if not ip.is_global:
            raise OSError("Non-public destination address.")

    return addresses


class _PinnedHTTPSConnection(http.client.HTTPSConnection):
    def connect(self) -> None:
        if self._tunnel_host:
            raise OSError("Outbound proxies are disabled.")

        addresses = _resolve_public_addresses(self.host, self.port)
        last_error: OSError | None = None
        for family, socktype, protocol, _, address in addresses:
            connection = socket.socket(family, socktype, protocol)
            try:
                if self.timeout is not None:
                    connection.settimeout(self.timeout)
                if self.source_address:
                    connection.bind(self.source_address)
                connection.connect(address)
                self.sock = self._context.wrap_socket(
                    connection,
                    server_hostname=self.host,
                )
                return
            except OSError as error:
                connection.close()
                last_error = error

        if last_error is not None:
            raise last_error
        raise OSError("No public destination address.")


class _SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    max_redirections = 3
    max_repeats = 1

    def redirect_request(
        self,
        request,
        response,
        code,
        message,
        headers,
        new_url,
    ):
        _validate_youtube_url(new_url)
        return super().redirect_request(
            request,
            response,
            code,
            message,
            headers,
            new_url,
        )


class _LimitedReader:
    def __init__(self, stream, limit: int) -> None:
        self._stream = stream
        self._limit = limit
        self._bytes_read = 0

    def read(self, size: int | None = -1) -> bytes:
        remaining = self._limit - self._bytes_read
        requested = remaining + 1 if size is None or size < 0 else min(size, remaining + 1)
        data = self._stream.read(requested)
        self._bytes_read += len(data)
        if self._bytes_read > self._limit:
            raise OSError("Metadata response exceeds the size limit.")
        return data

    def __getattr__(self, name: str):
        return getattr(self._stream, name)


class _ResponseSizeHandler(urllib.request.BaseHandler):
    handler_order = 400

    def http_response(self, request, response):
        content_length = response.headers.get("Content-Length")
        if content_length is not None:
            try:
                if int(content_length) > MAX_METADATA_RESPONSE_BYTES:
                    response.close()
                    raise OSError("Metadata response exceeds the size limit.")
            except ValueError:
                response.close()
                raise OSError("Invalid metadata response size.")

        if getattr(response, "fp", None) is not None:
            limited_stream = _LimitedReader(response.fp, MAX_METADATA_RESPONSE_BYTES)
            response.fp = limited_stream
            if hasattr(response, "file"):
                response.file = limited_stream
        return response

    https_response = http_response


class _SafeUrllibRH(UrllibRH):
    def _prepare_headers(self, request, headers):
        headers["Accept-Encoding"] = "identity"

    def _validate(self, request):
        _validate_youtube_url(request.url)
        if request.method not in {"GET", "POST", "HEAD"}:
            raise ValueError("Unsupported outbound request method.")

    def _create_instance(self, proxies, cookiejar, legacy_ssl_support=None):
        opener = urllib.request.OpenerDirector()
        handlers = [
            urllib.request.ProxyHandler({}),
            _PinnedHTTPSHandler(
                context=self._make_sslcontext(
                    legacy_ssl_support=legacy_ssl_support,
                )
            ),
            urllib.request.HTTPCookieProcessor(cookiejar),
            urllib.request.HTTPDefaultErrorHandler(),
            _ResponseSizeHandler(),
            urllib.request.HTTPErrorProcessor(),
            _SafeRedirectHandler(),
        ]
        for handler in handlers:
            opener.add_handler(handler)
        opener.addheaders = []
        return opener


class _PinnedHTTPSHandler(urllib.request.HTTPSHandler):
    def https_open(self, request):
        return self.do_open(
            _PinnedHTTPSConnection,
            request,
            context=self._context,
        )


class _NoopLogger:
    def debug(self, _: str) -> None:
        pass

    def info(self, _: str) -> None:
        # Intentionally ignore informational messages to keep adapter output quiet.
        pass

    def warning(self, _: str) -> None:
        pass

    def error(self, _: str) -> None:
        pass


class _SafeYoutubeDL(YoutubeDL):
    def build_request_director(self, handlers, preferences=None):
        return super().build_request_director([_SafeUrllibRH], preferences)


def _extract_options(url: str) -> YoutubeOptions:
    classification = classify_content_link(url)
    if classification.is_error() or classification.data != ContentSource.YOUTUBE:
        raise ValueError("Unsupported YouTube content.")
    _validate_youtube_url(url)
    params = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "skip_download": True,
        "socket_timeout": 8,
        "retries": 0,
        "extractor_retries": 0,
        "fragment_retries": 0,
        "logger": _NoopLogger(),
    }

    with _SafeYoutubeDL(params) as ydl:
        info = ydl.extract_info(url, download=False)

    if (
        not isinstance(info, dict)
        or info.get("extractor_key") != "Youtube"
        or info.get("_type") == "playlist"
    ):
        raise ValueError("Unsupported YouTube content.")

    raw_duration = info.get("duration")
    duration = (
        int(raw_duration)
        if isinstance(raw_duration, (int, float)) and raw_duration >= 0
        else None
    )
    if duration is not None and duration > MAX_CONTENT_DURATION_SECONDS:
        raise OverflowError("Content duration exceeds the analysis limit.")

    format_options: list[YoutubeFormatOption] = []
    format_indexes: dict[tuple[str, str | None, bool, bool], int] = {}
    seen_format_ids: set[str] = set()
    has_oversized_format = False
    for item in info.get("formats", []):
        if not isinstance(item, dict) or item.get("has_drm"):
            continue

        format_id = item.get("format_id")
        extension = item.get("ext")
        if (
            not isinstance(format_id, str)
            or not format_id
            or not re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", format_id)
            or not isinstance(extension, str)
            or extension not in {"mp4", "webm", "m4a", "3gp"}
            or format_id in seen_format_ids
        ):
            continue

        has_video = item.get("vcodec") not in (None, "none")
        has_audio = item.get("acodec") not in (None, "none")
        if not has_video and not has_audio:
            continue

        height = item.get("height")
        resolution = f"{height}p" if isinstance(height, int) and height > 0 else None
        size = item.get("filesize") or item.get("filesize_approx")
        size_estimate = int(size) if isinstance(size, (int, float)) and size > 0 else None
        if size_estimate is not None and size_estimate > MAX_CONTENT_SIZE_BYTES:
            has_oversized_format = True
            continue

        option = YoutubeFormatOption(
            format_id=format_id,
            extension=extension,
            resolution=resolution,
            file_size_estimate_bytes=size_estimate,
            has_video=has_video,
            has_audio=has_audio,
        )
        seen_format_ids.add(format_id)

        group_key = (extension, resolution, has_video, has_audio)
        existing_index = format_indexes.get(group_key)
        if existing_index is not None:
            existing_option = format_options[existing_index]
            if (size_estimate or 0) > (
                existing_option.file_size_estimate_bytes or 0
            ):
                format_options[existing_index] = option
        elif len(format_options) < MAX_FORMAT_OPTIONS:
            format_indexes[group_key] = len(format_options)
            format_options.append(option)

    if not format_options:
        if has_oversized_format:
            raise _ContentTooLargeError
        raise ValueError("No supported formats are available.")

    title = info.get("title")
    clean_title = unicodedata.normalize("NFC", title) if isinstance(title, str) else ""
    clean_title = "".join(
        character
        for character in clean_title
        if not unicodedata.category(character).startswith("C")
    ) if clean_title else "YouTube video"
    clean_title = " ".join(clean_title.split())[:200] or "YouTube video"

    return YoutubeOptions(
        title=clean_title,
        duration_seconds=duration,
        max_estimated_size_bytes=MAX_CONTENT_SIZE_BYTES,
        formats=tuple(format_options),
    )


def _options_to_dict(options: YoutubeOptions) -> dict[str, object]:
    return {
        "title": options.title,
        "duration_seconds": options.duration_seconds,
        "max_estimated_size_bytes": options.max_estimated_size_bytes,
        "formats": [
            {
                "format_id": item.format_id,
                "extension": item.extension,
                "resolution": item.resolution,
                "file_size_estimate_bytes": item.file_size_estimate_bytes,
                "has_video": item.has_video,
                "has_audio": item.has_audio,
            }
            for item in options.formats
        ],
    }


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
        try:
            completed = subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "app.integrations.youtube_options_adapter",
                ],
                input=json.dumps({"url": url}),
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                timeout=_ANALYSIS_TIMEOUT_SECONDS,
                cwd=_BACKEND_ROOT,
                check=False,
            )
        except subprocess.TimeoutExpired:
            return GenericAppResult.failure(YoutubeOptionsIssue.ANALYSIS_TIMEOUT)
        except OSError as error:
            logger.error("YouTube analysis process could not start: %s", type(error).__name__)
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        if completed.returncode != 0:
            logger.error("YouTube analysis process failed with exit code %s", completed.returncode)
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        if not isinstance(completed.stdout, str) or len(completed.stdout) > 128 * 1024:
            logger.error("YouTube analysis process returned oversized output")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        try:
            payload = json.loads(completed.stdout)
        except json.JSONDecodeError:
            logger.error("YouTube analysis process returned invalid output")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        if not isinstance(payload, dict) or payload.get("success") is not True:
            issue = payload.get("issue") if isinstance(payload, dict) else None
            if issue == YoutubeOptionsIssue.CONTENT_TOO_LONG.value:
                return GenericAppResult.failure(YoutubeOptionsIssue.CONTENT_TOO_LONG)
            if issue == YoutubeOptionsIssue.CONTENT_TOO_LARGE.value:
                return GenericAppResult.failure(YoutubeOptionsIssue.CONTENT_TOO_LARGE)
            return GenericAppResult.failure(YoutubeOptionsIssue.CONTENT_UNAVAILABLE)

        data = payload.get("data")
        if not isinstance(data, dict):
            logger.error("YouTube analysis process returned an invalid result")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        raw_formats = data.get("formats")
        title = data.get("title")
        duration = data.get("duration_seconds")
        max_estimated_size = data.get("max_estimated_size_bytes")
        if (
            not isinstance(raw_formats, list)
            or not raw_formats
            or not isinstance(title, str)
            or (duration is not None and type(duration) is not int)
            or type(max_estimated_size) is not int
        ):
            logger.error("YouTube analysis process returned no formats")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)
        try:
            formats = tuple(YoutubeFormatOption(**item) for item in raw_formats)
            options = YoutubeOptions(
                title=title,
                duration_seconds=duration,
                max_estimated_size_bytes=max_estimated_size,
                formats=formats,
            )
        except (KeyError, TypeError, ValueError):
            logger.error("YouTube analysis process returned malformed options")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)
        if (
            not options.title
            or len(options.title) > 200
            or not 1 <= len(options.formats) <= MAX_FORMAT_OPTIONS
            or options.max_estimated_size_bytes != MAX_CONTENT_SIZE_BYTES
            or (
                options.duration_seconds is not None
                and not 0 <= options.duration_seconds <= MAX_CONTENT_DURATION_SECONDS
            )
            or any(
                not isinstance(option.format_id, str)
                or not re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", option.format_id)
                or not isinstance(option.extension, str)
                or option.extension not in {"mp4", "webm", "m4a", "3gp"}
                or (
                    option.resolution is not None
                    and not isinstance(option.resolution, str)
                )
                or (
                    option.file_size_estimate_bytes is not None
                    and (
                        type(option.file_size_estimate_bytes) is not int
                        or option.file_size_estimate_bytes < 1
                    )
                )
                or type(option.has_video) is not bool
                or type(option.has_audio) is not bool
                for option in options.formats
            )
        ):
            logger.error("YouTube analysis process returned invalid option bounds")
            return GenericAppResult.failure(YoutubeOptionsIssue.INTERNAL_ERROR)

        return GenericAppResult.success(
            options
        )
    finally:
        _ANALYSIS_CONCURRENCY.release()


def _run_worker() -> None:
    try:
        request = json.load(sys.stdin)
        url = request.get("url") if isinstance(request, dict) else None
        if not isinstance(url, str):
            raise ValueError("Invalid input.")
        options = _extract_options(url)
        result = {"success": True, "data": _options_to_dict(options)}
    except OverflowError:
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_TOO_LONG.value,
        }
    except _ContentTooLargeError:
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_TOO_LARGE.value,
        }
    except Exception as error:
        logging.getLogger(__name__).error(
            "YouTube metadata extraction failed: %s",
            type(error).__name__,
        )
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value,
        }
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    _run_worker()
