import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.integrations.youtube_download_adapter import (
    _DOWNLOAD_CONCURRENCY,
    download_youtube_video,
)
from app.integrations.youtube_options_models import YoutubeDownloadIssue


class YoutubeDownloadAdapterTests(unittest.TestCase):
    @patch("app.integrations.youtube_download_adapter._validate_youtube_url")
    @patch("app.integrations.youtube_download_adapter._run_download_worker")
    def test_concurrency_permit_is_held_until_artifact_cleanup(
        self,
        run_worker,
        validate_url,
    ) -> None:
        def create_download(_url: str, _format_id: str, output_dir: str):
            (Path(output_dir) / "droply.mp4").write_bytes(b"video")
            return "droply.mp4", "A test video"

        run_worker.side_effect = create_download
        result = download_youtube_video(
            "https://youtube.com/watch?v=abc",
            "video-format",
        )

        self.assertTrue(result.is_success())
        artifact = result.data
        self.assertFalse(_DOWNLOAD_CONCURRENCY.acquire(blocking=False))

        artifact.cleanup()
        artifact.cleanup()

        self.assertFalse(artifact.path.exists())
        self.assertTrue(_DOWNLOAD_CONCURRENCY.acquire(blocking=False))
        _DOWNLOAD_CONCURRENCY.release()
        validate_url.assert_called_once()

    @patch("app.integrations.youtube_download_adapter._validate_youtube_url")
    @patch("app.integrations.youtube_download_adapter._run_download_worker")
    def test_failed_transfer_releases_concurrency_permit(
        self,
        run_worker,
        _validate_url,
    ) -> None:
        run_worker.return_value = YoutubeDownloadIssue.CONTENT_UNAVAILABLE

        result = download_youtube_video(
            "https://youtube.com/watch?v=abc",
            "video-format",
        )

        self.assertTrue(result.is_error())
        self.assertTrue(_DOWNLOAD_CONCURRENCY.acquire(blocking=False))
        _DOWNLOAD_CONCURRENCY.release()

    def test_cleanup_releases_permit_even_if_directory_cleanup_fails(self) -> None:
        from app.integrations.youtube_download_adapter import YoutubeDownloadArtifact

        temporary_directory = tempfile.TemporaryDirectory()
        artifact = YoutubeDownloadArtifact(
            path=Path(temporary_directory.name) / "droply.mp4",
            filename="video.mp4",
            media_type="video/mp4",
            size_bytes=1,
            temporary_directory=temporary_directory,
            release_concurrency=_DOWNLOAD_CONCURRENCY.release,
        )
        self.assertTrue(_DOWNLOAD_CONCURRENCY.acquire(blocking=False))
        with patch.object(
            temporary_directory,
            "cleanup",
            side_effect=OSError("cleanup failed"),
        ):
            with self.assertRaises(OSError):
                artifact.cleanup()

        temporary_directory.cleanup()
        self.assertTrue(_DOWNLOAD_CONCURRENCY.acquire(blocking=False))
        _DOWNLOAD_CONCURRENCY.release()


if __name__ == "__main__":
    unittest.main()
