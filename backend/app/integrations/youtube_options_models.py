from dataclasses import dataclass
from enum import Enum

MAX_CONTENT_DURATION_SECONDS = 3600
MAX_CONTENT_SIZE_BYTES = 100_000_000
MAX_FORMAT_OPTIONS = 30
MAX_DOWNLOAD_TIMEOUT_SECONDS = 180


class YoutubeDownloadIssue(str, Enum):
    CONTENT_UNAVAILABLE = "content_unavailable"
    CONTENT_TOO_LONG = "content_too_long"
    CONTENT_TOO_LARGE = "content_too_large"
    FORMAT_UNAVAILABLE = "format_unavailable"
    FFMPEG_UNAVAILABLE = "ffmpeg_unavailable"
    CONCURRENCY_LIMIT = "concurrency_limit"
    DOWNLOAD_TIMEOUT = "download_timeout"
    INTERNAL_ERROR = "internal_error"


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
