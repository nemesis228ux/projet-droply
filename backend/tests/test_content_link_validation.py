import unittest
from unittest.mock import MagicMock, patch

from app.common.utils.content_link_validation import (
    ContentLinkValidationIssue,
    ContentSource,
    classify_content_link,
)


class ContentLinkValidationTests(unittest.TestCase):
    def test_recognizes_selected_source_domains_and_subdomains(self) -> None:
        cases = {
            "https://youtube.com/watch?v=abc": ContentSource.YOUTUBE,
            "https://youtube.com:443/watch?v=abc": ContentSource.YOUTUBE,
            "https://youtu.be/abc": ContentSource.YOUTUBE,
            "https://m.youtube.com/watch?v=abc": ContentSource.YOUTUBE,
            "https://player.vimeo.com/video/123": ContentSource.VIMEO,
        }

        for url, expected_source in cases.items():
            with self.subTest(url=url):
                result = classify_content_link(url)
                self.assertTrue(result.is_success())
                self.assertEqual(result.data, expected_source)

    def test_rejects_unsafe_or_malformed_urls(self) -> None:
        urls = [
            "http://youtube.com/watch?v=abc",
            "https://user:password@youtube.com/watch?v=abc",
            "https://youtube.com:8443/watch?v=abc",
            "https://127.0.0.1/video",
            "https://10.1.2.3/video",
            "https://169.254.169.254/latest/meta-data",
            "https://192.168.1.1/video",
            "https://[::1]/video",
            "https://[fd00::1]/video",
            "https://youtube.com\\@127.0.0.1/video",
            "https://youtube.com/\nvideo",
            "https://",
        ]

        for url in urls:
            with self.subTest(url=url):
                result = classify_content_link(url)
                self.assertTrue(result.is_error())
                self.assertEqual(
                    result.error,
                    ContentLinkValidationIssue.INVALID_URL,
                )

    @patch("socket.getaddrinfo")
    def test_rejects_unconfigured_hosts_without_network_lookup(
        self,
        resolve_host: MagicMock,
    ) -> None:
        for url in (
            "https://example.com/video",
            "https://youtube.com.evil.example/video",
        ):
            with self.subTest(url=url):
                result = classify_content_link(url)
                self.assertTrue(result.is_error())
                self.assertEqual(
                    result.error,
                    ContentLinkValidationIssue.UNSUPPORTED_SOURCE,
                )

        resolve_host.assert_not_called()

    def test_rejects_urls_over_the_length_limit(self) -> None:
        result = classify_content_link(
            f"https://youtube.com/{'a' * 2048}"
        )

        self.assertTrue(result.is_error())
        self.assertEqual(
            result.error,
            ContentLinkValidationIssue.INVALID_URL,
        )
