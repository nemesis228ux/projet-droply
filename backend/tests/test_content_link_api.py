import os
import unittest

from fastapi.testclient import TestClient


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
