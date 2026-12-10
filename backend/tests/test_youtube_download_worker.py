import unittest

from app.integrations.youtube_download_worker import (
    _DownloadTooLargeError,
    _build_format_selector,
    _size_limit_hook,
    _UnsupportedFormatError,
)
from app.integrations.youtube_options_models import (
    MAX_CONTENT_SIZE_BYTES,
    YoutubeFormatOption,
    YoutubeOptions,
)


class YoutubeDownloadWorkerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.options = YoutubeOptions(
            title="A test video",
            duration_seconds=30,
            max_estimated_size_bytes=MAX_CONTENT_SIZE_BYTES,
            formats=(
                YoutubeFormatOption(
                    format_id="video",
                    extension="mp4",
                    resolution="720p",
                    file_size_estimate_bytes=60,
                    has_video=True,
                    has_audio=False,
                ),
                YoutubeFormatOption(
                    format_id="audio",
                    extension="m4a",
                    resolution=None,
                    file_size_estimate_bytes=40,
                    has_video=False,
                    has_audio=True,
                ),
            ),
        )

    def test_selects_compatible_audio_for_video_only_format(self) -> None:
        self.assertEqual(
            _build_format_selector(self.options, "video"),
            "video+audio",
        )

    def test_rejects_format_id_not_in_fresh_options(self) -> None:
        with self.assertRaises(_UnsupportedFormatError):
            _build_format_selector(self.options, "https://example.com/stream")

    def test_size_hook_limits_combined_audio_and_video_bytes(self) -> None:
        check_size = _size_limit_hook()
        check_size(
            {
                "status": "downloading",
                "downloaded_bytes": 60_000_000,
                "info_dict": {"format_id": "video"},
            }
        )

        with self.assertRaises(_DownloadTooLargeError):
            check_size(
                {
                    "status": "downloading",
                    "downloaded_bytes": 50_000_001,
                    "info_dict": {"format_id": "audio"},
                }
            )

    def test_size_hook_ignores_duplicate_progress_updates(self) -> None:
        check_size = _size_limit_hook()
        status = {
            "status": "downloading",
            "downloaded_bytes": 60_000_000,
            "info_dict": {"format_id": "video"},
        }

        check_size(status)
        check_size(status)
        check_size(
            {
                "status": "downloading",
                "downloaded_bytes": 40_000_000,
                "info_dict": {"format_id": "audio"},
            }
        )


if __name__ == "__main__":
    unittest.main()
