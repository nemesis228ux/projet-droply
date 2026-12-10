import re
import unicodedata

from app.common.utils.content_link_validation import (
    ContentSource,
    classify_content_link,
)
from app.integrations.youtube_network import _SafeYoutubeDL, _validate_youtube_url
from app.integrations.youtube_options_models import (
    MAX_CONTENT_DURATION_SECONDS,
    MAX_CONTENT_SIZE_BYTES,
    MAX_FORMAT_OPTIONS,
    YoutubeFormatOption,
    YoutubeOptions,
    _ContentTooLargeError,
    is_safe_thumbnail_url,
)


class _NoopLogger:
    def debug(self, _: str) -> None:
        # Intentionally suppress youtube-dl debug messages from reaching application logs.
        pass

    def info(self, _: str) -> None:
        # Keep informational youtube-dl output out of application logs.
        pass

    def warning(self, _: str) -> None:
        # Suppress youtube-dl warnings so they do not reach application logs.
        pass

    def error(self, _: str) -> None:
        # Keep youtube-dl error output suppressed; callers handle extraction failures.
        pass


def _extract_info(url: str) -> dict:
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
    return info


def _extract_duration(info: dict) -> int | None:
    raw_duration = info.get("duration")
    duration = (
        int(raw_duration)
        if isinstance(raw_duration, (int, float)) and raw_duration >= 0
        else None
    )
    if duration is not None and duration > MAX_CONTENT_DURATION_SECONDS:
        raise OverflowError("Content duration exceeds the analysis limit.")
    return duration


def _format_item_is_supported(item: object, seen_format_ids: set[str]) -> bool:
    if not isinstance(item, dict) or item.get("has_drm"):
        return False

    format_id = item.get("format_id")
    extension = item.get("ext")
    return (
        isinstance(format_id, str)
        and bool(format_id)
        and re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", format_id) is not None
        and isinstance(extension, str)
        and extension in {"mp4", "webm", "m4a", "3gp"}
        and format_id not in seen_format_ids
    )


def _make_format_option(
    item: dict,
) -> tuple[YoutubeFormatOption | None, bool]:
    format_id = item["format_id"]
    extension = item["ext"]
    has_video = item.get("vcodec") not in (None, "none")
    has_audio = item.get("acodec") not in (None, "none")
    if not has_video and not has_audio:
        return None, False

    height = item.get("height")
    resolution = f"{height}p" if isinstance(height, int) and height > 0 else None
    size = item.get("filesize") or item.get("filesize_approx")
    size_estimate = int(size) if isinstance(size, (int, float)) and size > 0 else None
    if size_estimate is not None and size_estimate > MAX_CONTENT_SIZE_BYTES:
        return None, True

    return (
        YoutubeFormatOption(
            format_id=format_id,
            extension=extension,
            resolution=resolution,
            file_size_estimate_bytes=size_estimate,
            has_video=has_video,
            has_audio=has_audio,
        ),
        False,
    )


def _extract_formats(info: dict) -> list[YoutubeFormatOption]:
    format_options: list[YoutubeFormatOption] = []
    format_indexes: dict[tuple[str, str | None, bool, bool], int] = {}
    seen_format_ids: set[str] = set()
    has_oversized_format = False
    for item in info.get("formats", []):
        if not _format_item_is_supported(item, seen_format_ids):
            continue

        option, is_oversized = _make_format_option(item)
        has_oversized_format = has_oversized_format or is_oversized
        if option is None:
            continue

        seen_format_ids.add(option.format_id)
        group_key = (
            option.extension,
            option.resolution,
            option.has_video,
            option.has_audio,
        )
        existing_index = format_indexes.get(group_key)
        if existing_index is not None:
            existing_option = format_options[existing_index]
            if (option.file_size_estimate_bytes or 0) > (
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
    return format_options


def _clean_title(info: dict) -> str:
    title = info.get("title")
    clean_title = unicodedata.normalize("NFC", title) if isinstance(title, str) else ""
    clean_title = "".join(
        character
        for character in clean_title
        if not unicodedata.category(character).startswith("C")
    ) if clean_title else "YouTube video"
    return " ".join(clean_title.split())[:200] or "YouTube video"


def _extract_thumbnail_url(info: dict) -> str | None:
    thumbnail_url = info.get("thumbnail")
    if isinstance(thumbnail_url, str) and is_safe_thumbnail_url(thumbnail_url):
        return thumbnail_url
    return None


def extract_youtube_options(url: str) -> YoutubeOptions:
    classification = classify_content_link(url)
    if classification.is_error() or classification.data != ContentSource.YOUTUBE:
        raise ValueError("Unsupported YouTube content.")
    _validate_youtube_url(url)
    info = _extract_info(url)
    duration = _extract_duration(info)
    format_options = _extract_formats(info)
    clean_title = _clean_title(info)

    return YoutubeOptions(
        title=clean_title,
        duration_seconds=duration,
        max_estimated_size_bytes=MAX_CONTENT_SIZE_BYTES,
        formats=tuple(format_options),
        thumbnail_url=_extract_thumbnail_url(info),
    )


def options_to_dict(options: YoutubeOptions) -> dict[str, object]:
    return {
        "title": options.title,
        "thumbnail_url": options.thumbnail_url,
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
