import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.common.app_result import GenericAppResult
from app.integrations.youtube_options_adapter import (
    YoutubeFormatOption,
    YoutubeOptions,
    YoutubeOptionsIssue,
)
from app.integrations.youtube_download_adapter import YoutubeDownloadArtifact


class ContentLinkApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ.setdefault("APP_NAME", "Droply tests")
        os.environ.setdefault("APP_ENV", "test")
        os.environ.setdefault("API_PREFIX", "/api/v1")
        os.environ.setdefault("API_PORT", "8000")
        os.environ.setdefault("START_PERIOD", "0")
        os.environ.setdefault("APP_VERSION", "test")
        os.environ.setdefault("CORS_ORIGINS", "http://testserver")
        os.environ.setdefault("LOG_DIR", ".")

        from app.core.config import settings
        from app.main import app

        cls.api_prefix = settings.API_PREFIX
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client.close()

    def test_existing_health_endpoint_still_works(self) -> None:
        response = self.client.get(f"{self.api_prefix}/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_valid_selected_source_is_recognized_without_analysis(self) -> None:
        response = self.client.post(
            f"{self.api_prefix}/content-links/validate",
            json={"url": "https://youtu.be/example"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "success": True,
                "result": {
                    "source": "youtube",
                    "analysis_available": False,
                    "message": (
                        "Domaine reconnu. L'analyse des métadonnées n'est pas "
                        "encore disponible."
                    ),
                },
                "error": None,
            },
        )

    def test_unsupported_source_returns_safe_error(self) -> None:
        url = "https://example.com/private?token=secret"
        response = self.client.post(
            f"{self.api_prefix}/content-links/validate",
            json={"url": url},
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.json()["success"])
        self.assertEqual(
            response.json()["error"]["error_message"],
            "Cette source de contenu n'est pas prise en charge.",
        )
        self.assertNotIn(url, response.text)

    def test_invalid_request_uses_safe_api_error_envelope(self) -> None:
        url = f"https://youtube.com/{'a' * 2048}"
        response = self.client.post(
            f"{self.api_prefix}/content-links/validate",
            json={"url": url},
        )

        self.assertEqual(response.status_code, 422)
        self.assertFalse(response.json()["success"])
        self.assertEqual(
            response.json()["error"]["error_message"],
            "Erreur de validation des données.",
        )
        self.assertNotIn(url, response.text)

    @patch("app.services.content_options_service.get_youtube_options")
    def test_options_endpoint_returns_real_options_without_provider_urls(
        self,
        get_options,
    ) -> None:
        get_options.return_value = GenericAppResult.success(
            YoutubeOptions(
                title="A test video",
                thumbnail_url="https://i.ytimg.com/vi/abc/hqdefault.jpg",
                duration_seconds=42,
                max_estimated_size_bytes=100000000,
                formats=(
                    YoutubeFormatOption(
                        format_id="22",
                        extension="mp4",
                        resolution="720p",
                        file_size_estimate_bytes=1000,
                        has_video=True,
                        has_audio=True,
                    ),
                ),
            )
        )

        response = self.client.post(
            f"{self.api_prefix}/content-links/options",
            json={"url": "https://youtube.com/watch?v=abc"},
        )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["result"]["title"], "A test video")
        self.assertEqual(
            body["result"]["thumbnail_url"],
            "https://i.ytimg.com/vi/abc/hqdefault.jpg",
        )
        self.assertEqual(body["result"]["formats"][0]["format_id"], "22")
        self.assertNotIn("url", body["result"]["formats"][0])

    @patch("app.services.content_options_service.get_youtube_options")
    def test_options_endpoint_rejects_vimeo_without_external_call(
        self,
        get_options,
    ) -> None:
        response = self.client.post(
            f"{self.api_prefix}/content-links/options",
            json={"url": "https://vimeo.com/123"},
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["error"]["error_message"],
            "Cette source de contenu n'est pas prise en charge.",
        )
        get_options.assert_not_called()

    @patch("app.services.content_options_service.get_youtube_options")
    def test_options_endpoint_returns_safe_error_when_source_is_unavailable(
        self,
        get_options,
    ) -> None:
        submitted_url = "https://youtube.com/watch?v=private-token"
        get_options.return_value = GenericAppResult.failure(
            YoutubeOptionsIssue.CONTENT_UNAVAILABLE
        )

        response = self.client.post(
            f"{self.api_prefix}/content-links/options",
            json={"url": submitted_url},
        )

        self.assertEqual(response.status_code, 502)
        self.assertNotIn(submitted_url, response.text)

    @patch("app.services.content_options_service.get_youtube_options")
    def test_options_endpoint_reports_estimated_size_limit(
        self,
        get_options,
    ) -> None:
        get_options.return_value = GenericAppResult.failure(
            YoutubeOptionsIssue.CONTENT_TOO_LARGE
        )

        response = self.client.post(
            f"{self.api_prefix}/content-links/options",
            json={"url": "https://youtube.com/watch?v=abc"},
        )

        self.assertEqual(response.status_code, 413)
        self.assertIn("100 Mo", response.json()["error"]["error_message"])

    @patch("app.routers.v1.content_link_router.ContentDownloadService.download")
    def test_download_endpoint_streams_file_and_cleans_temporary_directory(
        self,
        download,
    ) -> None:
        from app.common.app_result import GenericAppResult

        temporary_directory = tempfile.TemporaryDirectory()
        download_path = Path(temporary_directory.name) / "droply.mp4"
        download_path.write_bytes(b"video bytes")
        artifact = YoutubeDownloadArtifact(
            path=download_path,
            filename="A test video.mp4",
            media_type="video/mp4",
            size_bytes=download_path.stat().st_size,
            temporary_directory=temporary_directory,
        )
        download.return_value = GenericAppResult.success(artifact)

        response = self.client.post(
            f"{self.api_prefix}/content-links/download",
            json={
                "url": "https://youtube.com/watch?v=abc",
                "format_id": "22",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, b"video bytes")
        self.assertEqual(response.headers["cache-control"], "no-store")
        self.assertIn("attachment", response.headers["content-disposition"])
        self.assertFalse(Path(temporary_directory.name).exists())
        download.assert_called_once_with(
            "https://youtube.com/watch?v=abc",
            "22",
        )
