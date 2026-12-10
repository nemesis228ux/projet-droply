import json
import importlib
import logging
import re
import sys
from pathlib import Path

from app.integrations.youtube_metadata import extract_youtube_options
from app.integrations.youtube_network import _SafeYoutubeDL
from app.integrations.youtube_options_models import (
    MAX_CONTENT_SIZE_BYTES,
    YoutubeDownloadIssue,
    YoutubeFormatOption,
    YoutubeOptions,
)

logger = logging.getLogger(__name__)


class _DownloadTooLargeError(Exception):
    pass


class _UnsupportedFormatError(Exception):
    pass


class _FFmpegUnavailableError(Exception):
    pass


class _NoopLogger:
    def debug(self, _: str) -> None:
        pass

    def info(self, _: str) -> None:
        pass

    def warning(self, _: str) -> None:
        pass

    def error(self, _: str) -> None:
        pass


def _choose_audio_format(
    video: YoutubeFormatOption,
    formats: tuple[YoutubeFormatOption, ...],
) -> YoutubeFormatOption:
    audio_formats = [
        item
        for item in formats
        if item.has_audio and not item.has_video
    ]
    preferred_extension = {
        "mp4": "m4a",
        "webm": "webm",
        "3gp": "m4a",
    }.get(video.extension)
    compatible_formats = [
        item
        for item in audio_formats
        if (
            video.file_size_estimate_bytes is None
            or item.file_size_estimate_bytes is None
            or (
                video.file_size_estimate_bytes + item.file_size_estimate_bytes
                <= MAX_CONTENT_SIZE_BYTES
            )
        )
    ]
    if not compatible_formats:
        raise _UnsupportedFormatError

    compatible_formats.sort(
        key=lambda item: (
            item.extension != preferred_extension,
            -(item.file_size_estimate_bytes or 0),
        )
    )
    return compatible_formats[0]


def _build_format_selector(
    options: YoutubeOptions,
    format_id: str,
) -> str:
    if not re.fullmatch(r"[A-Za-z0-9._+-]{1,64}", format_id):
        raise _UnsupportedFormatError

    selected = next(
        (item for item in options.formats if item.format_id == format_id),
        None,
    )
    if selected is None:
        raise _UnsupportedFormatError
    if selected.has_video and not selected.has_audio:
        audio = _choose_audio_format(selected, options.formats)
        return f"{selected.format_id}+{audio.format_id}"
    return selected.format_id


def _size_limit_hook():
    downloaded_total = 0
    downloaded_by_format: dict[str, int] = {}

    def check_size(status: dict) -> None:
        nonlocal downloaded_total
        if status.get("status") != "downloading":
            return

        downloaded = status.get("downloaded_bytes")
        if type(downloaded) is not int:
            return
        if downloaded > MAX_CONTENT_SIZE_BYTES:
            raise _DownloadTooLargeError

        info = status.get("info_dict")
        format_id = info.get("format_id") if isinstance(info, dict) else None
        key = format_id if isinstance(format_id, str) else "unknown"
        previous = downloaded_by_format.get(key, 0)
        downloaded_total += max(downloaded - previous, 0)
        downloaded_by_format[key] = max(previous, downloaded)
        if downloaded_total > MAX_CONTENT_SIZE_BYTES:
            raise _DownloadTooLargeError

    return check_size


def _download(url: str, format_id: str, output_dir: Path) -> dict[str, str]:
    options = extract_youtube_options(url)
    format_selector = _build_format_selector(options, format_id)

    params: dict[str, object] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "format": format_selector,
        "outtmpl": str(output_dir / "droply.%(ext)s"),
        "max_filesize": MAX_CONTENT_SIZE_BYTES,
        "progress_hooks": [_size_limit_hook()],
        "logger": _NoopLogger(),
    }
    if any(
        item.format_id == format_id and item.has_video and not item.has_audio
        for item in options.formats
    ):
        try:
            imageio_ffmpeg = importlib.import_module("imageio_ffmpeg")
        except ImportError as error:
            raise _FFmpegUnavailableError from error
        params["ffmpeg_location"] = imageio_ffmpeg.get_ffmpeg_exe()

    with _SafeYoutubeDL(params) as ydl:
        ydl.download([url])

    output_files = [
        path
        for path in output_dir.glob("droply.*")
        if path.is_file()
        and not path.is_symlink()
        and not path.name.endswith((".part", ".ytdl"))
    ]
    if len(output_files) != 1:
        raise ValueError("Expected one completed output file.")

    output_file = output_files[0]
    if output_file.stat().st_size > MAX_CONTENT_SIZE_BYTES:
        raise _DownloadTooLargeError
    if output_file.stat().st_size <= 0:
        raise ValueError("Downloaded file is empty.")
    return {"filename": output_file.name, "title": options.title}


def _run_worker() -> None:
    try:
        request = json.load(sys.stdin)
        url = request.get("url") if isinstance(request, dict) else None
        format_id = request.get("format_id") if isinstance(request, dict) else None
        output_dir = request.get("output_dir") if isinstance(request, dict) else None
        if (
            not isinstance(url, str)
            or not isinstance(format_id, str)
            or not isinstance(output_dir, str)
        ):
            raise ValueError("Invalid input.")
        if not Path(output_dir).is_dir():
            raise ValueError("Invalid output directory.")
        result = {
            "success": True,
            "data": _download(url, format_id, Path(output_dir)),
        }
    except OverflowError:
        result = {
            "success": False,
            "issue": YoutubeDownloadIssue.CONTENT_TOO_LONG.value,
        }
    except _DownloadTooLargeError:
        result = {
            "success": False,
            "issue": YoutubeDownloadIssue.CONTENT_TOO_LARGE.value,
        }
    except _UnsupportedFormatError:
        result = {
            "success": False,
            "issue": YoutubeDownloadIssue.FORMAT_UNAVAILABLE.value,
        }
    except _FFmpegUnavailableError:
        result = {
            "success": False,
            "issue": YoutubeDownloadIssue.FFMPEG_UNAVAILABLE.value,
        }
    except Exception as error:
        logger.exception(
            "YouTube media transfer failed: %s",
            type(error).__name__,
        )
        result = {
            "success": False,
            "issue": YoutubeDownloadIssue.CONTENT_UNAVAILABLE.value,
        }
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    _run_worker()
