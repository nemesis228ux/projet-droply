import json
import socket
import unittest
from email.message import Message
from io import BytesIO
from subprocess import CompletedProcess
from unittest.mock import MagicMock, patch
from urllib.request import Request

from app.integrations.youtube_options_adapter import (
    YoutubeOptionsIssue,
    _ANALYSIS_CONCURRENCY,
    _parse_worker_output,
    get_youtube_options,
)
from app.integrations.youtube_metadata import (
    extract_youtube_options as _extract_options,
    options_to_dict,
)
from app.integrations.youtube_network import (
    _LimitedReader,
    _PinnedHTTPSConnection,
    _PinnedHTTPSHandler,
    _ResponseSizeHandler,
    _SafeRedirectHandler,
    _SafeUrllibRH,
    _SafeYoutubeDL,
    _UnsupportedOutboundHostError,
    _resolve_public_addresses,
    _validate_youtube_url,
)
from app.integrations.youtube_options_models import (
    MAX_CONTENT_DURATION_SECONDS,
    MAX_CONTENT_SIZE_BYTES,
    _ContentTooLargeError,
    is_safe_thumbnail_url,
)


class YoutubeOptionsAdapterTests(unittest.TestCase):
    def test_worker_failure_logs_only_a_safe_diagnostic_code(self) -> None:
        payload = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value,
            "diagnostic_code": (
                "RequestError_UnsupportedOutboundHost_consent.youtube.com"
            ),
            "provider_message": "token=private-value",
        }

        with self.assertLogs(
            "app.integrations.youtube_options_adapter",
            level="WARNING",
        ) as captured:
            result = _parse_worker_output(json.dumps(payload))

        self.assertEqual(result, YoutubeOptionsIssue.CONTENT_UNAVAILABLE)
        self.assertIn(
            "RequestError_UnsupportedOutboundHost_consent.youtube.com",
            captured.output[0],
        )
        self.assertNotIn("private-value", captured.output[0])

        payload["diagnostic_code"] = "DownloadError https://example.com"
        with self.assertLogs(
            "app.integrations.youtube_options_adapter",
            level="WARNING",
        ) as captured:
            _parse_worker_output(json.dumps(payload))

        self.assertNotIn("example.com", captured.output[0])
        self.assertIn("without a safe diagnostic code", captured.output[0])

    @patch("app.integrations.youtube_options_worker.extract_youtube_options")
    def test_worker_failure_output_omits_raw_error_message(
        self,
        extract_options: MagicMock,
    ) -> None:
        from contextlib import redirect_stdout
        from io import StringIO
        from app.integrations.youtube_options_worker import _run_worker
        from yt_dlp.networking.exceptions import RequestError

        extract_options.side_effect = RequestError(
            "private provider message",
            cause=TimeoutError("private token value"),
        )
        output = StringIO()
        request = StringIO(
            json.dumps({"url": "https://youtube.com/watch?v=abc"})
        )

        with patch("sys.stdin", request), redirect_stdout(output):
            _run_worker()

        result = json.loads(output.getvalue())
        self.assertEqual(
            result["issue"],
            YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value,
        )
        self.assertEqual(
            result["diagnostic_code"],
            "RequestError_TimeoutError",
        )
        self.assertNotIn("private provider message", output.getvalue())
        self.assertNotIn("private token value", output.getvalue())

    def test_worker_maps_download_error_to_safe_provider_category(self) -> None:
        from app.integrations.youtube_options_worker import _diagnostic_code
        from yt_dlp.utils import DownloadError, ExtractorError

        provider_error = ExtractorError(
            "private provider message",
            video_id="private-video-id",
            ie="Youtube",
        )
        provider_error.orig_msg = (
            "HTTP Error 403: Forbidden at "
            "https://private.example/path?token=secret"
        )
        download_error = DownloadError(
            "private download message",
            exc_info=(type(provider_error), provider_error, None),
        )

        self.assertEqual(
            _diagnostic_code(download_error),
            "DownloadError_ExtractorError_HTTPStatus403",
        )
        self.assertNotIn("private", _diagnostic_code(download_error))
        self.assertNotIn("https", _diagnostic_code(download_error))
        self.assertNotIn("secret", _diagnostic_code(download_error))

        provider_error.orig_msg = "Sign in to confirm you're not a bot"
        self.assertEqual(
            _diagnostic_code(download_error),
            "DownloadError_ExtractorError_YouTubeBotChallenge",
        )

    @patch("app.integrations.youtube_options_worker.extract_youtube_options")
    def test_worker_maps_known_outbound_validation_error_safely(
        self,
        extract_options: MagicMock,
    ) -> None:
        from contextlib import redirect_stdout
        from io import StringIO
        from app.integrations.youtube_options_worker import _run_worker
        from yt_dlp.networking.exceptions import RequestError

        extract_options.side_effect = RequestError(
            "private provider message",
            cause=_UnsupportedOutboundHostError("consent.youtube.com"),
        )
        output = StringIO()
        request = StringIO(
            json.dumps({"url": "https://youtube.com/watch?v=abc"})
        )

        with patch("sys.stdin", request), redirect_stdout(output):
            _run_worker()

        result = json.loads(output.getvalue())
        self.assertEqual(
            result["diagnostic_code"],
            "RequestError_UnsupportedOutboundHost_consent.youtube.com",
        )
        self.assertNotIn("private provider message", output.getvalue())
        self.assertNotIn("Unsupported outbound host.", output.getvalue())
        self.assertNotIn("https://", output.getvalue())

    @patch("app.integrations.youtube_options_worker.extract_youtube_options")
    def test_worker_logs_only_the_rejected_hostname(
        self,
        extract_options: MagicMock,
    ) -> None:
        from contextlib import redirect_stdout
        from io import StringIO
        from app.integrations.youtube_options_worker import _run_worker
        from yt_dlp.networking.exceptions import RequestError

        extract_options.side_effect = RequestError(
            "failed for https://private.example/path?token=value",
            cause=_UnsupportedOutboundHostError("private.example"),
        )
        output = StringIO()
        request = StringIO(
            json.dumps({"url": "https://youtube.com/watch?v=abc"})
        )

        with patch("sys.stdin", request), redirect_stdout(output):
            _run_worker()

        result = json.loads(output.getvalue())
        self.assertEqual(
            result["diagnostic_code"],
            "RequestError_UnsupportedOutboundHost_private.example",
        )
        self.assertNotIn("https://", output.getvalue())
        self.assertNotIn("/path", output.getvalue())
        self.assertNotIn("token=value", output.getvalue())
        self.assertNotIn("failed for", output.getvalue())

    def test_only_allows_youtube_https_hosts(self) -> None:
        for url in (
            "https://youtube.com/watch?v=abc",
            "https://www.youtube.com/watch?v=abc",
            "https://m.youtube.com/watch?v=abc",
            "https://youtu.be/abc",
            "https://youtubei.googleapis.com/youtubei/v1/player",
            "https://manifest.googlevideo.com/api/manifest/hls_variant",
            "https://r1---sn.googlevideo.com/video",
            "https://www.google.com/",
        ):
            with self.subTest(url=url):
                self.assertTrue(_validate_youtube_url(url))

        with self.assertRaises(_UnsupportedOutboundHostError) as error:
            _validate_youtube_url("https://consent.youtube.com/watch")
        self.assertEqual(
            error.exception.diagnostic_code,
            "UnsupportedOutboundHost_consent.youtube.com",
        )
        with self.assertRaises(_UnsupportedOutboundHostError) as error:
            _validate_youtube_url("https://accounts.google.com/ServiceLogin")
        self.assertEqual(
            error.exception.diagnostic_code,
            "UnsupportedOutboundHost_accounts.google.com",
        )

        for url in (
            "http://youtube.com/watch?v=abc",
            "https://youtube.com.evil.example/watch?v=abc",
            "https://evil.youtube.com/watch?v=abc",
            "https://googlevideo.com.evil.example/video",
            "https://user@youtube.com/watch?v=abc",
            "https://youtube.com:8443/watch?v=abc",
            "https://127.0.0.1/video",
            "https://example.com/video",
        ):
            with self.subTest(url=url):
                with self.assertRaises(ValueError):
                    _validate_youtube_url(url)

    def test_redirect_to_non_youtube_host_is_rejected(self) -> None:
        handler = _SafeRedirectHandler()

        for destination in (
            "https://127.0.0.1/private",
            "https://example.com/video",
        ):
            with self.subTest(destination=destination):
                with self.assertRaises(ValueError):
                    handler.redirect_request(
                        Request("https://www.youtube.com/watch?v=abc"),
                        None,
                        302,
                        "Found",
                        {},
                        destination,
                    )

    def test_pinned_https_handler_uses_supported_connection_arguments(self) -> None:
        context = MagicMock()
        handler = _PinnedHTTPSHandler(context=context)
        request = Request("https://youtube.com/watch?v=abc")

        with patch.object(handler, "do_open", return_value="response") as do_open:
            response = handler.https_open(request)

        self.assertEqual(response, "response")
        do_open.assert_called_once_with(
            _PinnedHTTPSConnection,
            request,
            context=context,
        )

    def test_youtube_dl_uses_only_guarded_network_handler(self) -> None:
        with _SafeYoutubeDL({"quiet": True}) as ydl:
            self.assertEqual(list(ydl._request_director.handlers), ["_SafeUrllib"])

    def test_guarded_urllib_requests_uncompressed_responses(self) -> None:
        handler = _SafeUrllibRH(
            logger=MagicMock(),
            headers={},
            cookiejar=None,
            proxies={},
        )
        headers = {}

        handler._prepare_headers(None, headers)

        self.assertEqual(headers["Accept-Encoding"], "identity")

    @patch("app.integrations.youtube_network.socket.getaddrinfo")
    def test_dns_resolution_rejects_private_destinations(
        self,
        getaddrinfo: MagicMock,
    ) -> None:
        getaddrinfo.return_value = [
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))
        ]

        with self.assertRaises(OSError):
            _resolve_public_addresses("youtube.com", 443)

    def test_metadata_reader_enforces_response_byte_limit(self) -> None:
        reader = _LimitedReader(BytesIO(b"12345"), limit=4)

        with self.assertRaises(OSError):
            reader.read()

    def test_metadata_response_wraps_urllib_stream_with_byte_limit(self) -> None:
        from urllib.response import addinfourl

        response = addinfourl(
            BytesIO(b"12345"),
            Message(),
            "https://www.youtube.com",
            200,
        )
        with patch(
            "app.integrations.youtube_network.MAX_METADATA_RESPONSE_BYTES",
            4,
        ):
            _ResponseSizeHandler().http_response(None, response)

        with self.assertRaises(OSError):
            response.read()

    @patch("app.integrations.youtube_network.socket.socket")
    @patch("app.integrations.youtube_network._resolve_public_addresses")
    def test_https_connection_uses_the_validated_ip(
        self,
        resolve_addresses: MagicMock,
        create_socket: MagicMock,
    ) -> None:
        address = (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("8.8.8.8", 443))
        resolve_addresses.return_value = [address]
        connection_socket = MagicMock()
        create_socket.return_value = connection_socket
        tls_socket = object()
        context = MagicMock()
        context.wrap_socket.return_value = tls_socket

        connection = _PinnedHTTPSConnection(
            "youtube.com",
            443,
            timeout=2,
            context=context,
        )
        connection.connect()

        connection_socket.connect.assert_called_once_with(address[4])
        context.wrap_socket.assert_called_once_with(
            connection_socket,
            server_hostname="youtube.com",
        )
        self.assertIs(connection.sock, tls_socket)

    @patch("app.integrations.youtube_metadata._SafeYoutubeDL")
    def test_extraction_returns_only_sanitized_format_fields(
        self,
        youtube_dl_class: MagicMock,
    ) -> None:
        info = {
            "extractor_key": "Youtube",
            "title": "  A test video  ",
            "thumbnail": "https://i.ytimg.com/vi/abc/hqdefault.jpg",
            "duration": 120,
            "formats": [
                {
                    "format_id": "22",
                    "ext": "mp4",
                    "height": 720,
                    "vcodec": "avc1",
                    "acodec": "mp4a",
                    "filesize": 1000,
                    "url": "https://private.example/secret",
                },
                {
                    "format_id": "drm",
                    "ext": "mp4",
                    "vcodec": "avc1",
                    "acodec": "mp4a",
                    "has_drm": True,
                },
            ],
        }
        youtube_dl_class.return_value.__enter__.return_value.extract_info.return_value = info

        options = _extract_options("https://youtube.com/watch?v=abc")

        self.assertEqual(options.title, "A test video")
        self.assertEqual(
            options.thumbnail_url,
            "https://i.ytimg.com/vi/abc/hqdefault.jpg",
        )
        self.assertEqual(
            options_to_dict(options)["thumbnail_url"],
            "https://i.ytimg.com/vi/abc/hqdefault.jpg",
        )
        self.assertEqual(len(options.formats), 1)
        self.assertEqual(options.formats[0].format_id, "22")
        self.assertNotIn("url", options.formats[0].__dict__)

    def test_thumbnail_url_is_limited_to_https_youtube_image_host(self) -> None:
        self.assertTrue(
            is_safe_thumbnail_url("https://i.ytimg.com/vi/abc/hqdefault.jpg")
        )
        for thumbnail_url in (
            "http://i.ytimg.com/vi/abc/hqdefault.jpg",
            "https://evil.example/thumbnail.jpg",
            "https://i.ytimg.com.evil.example/thumbnail.jpg",
            "https://user@i.ytimg.com/thumbnail.jpg",
            "https://i.ytimg.com:8443/thumbnail.jpg",
            "https://i.ytimg.com",
        ):
            with self.subTest(thumbnail_url=thumbnail_url):
                self.assertFalse(is_safe_thumbnail_url(thumbnail_url))

    @patch("app.integrations.youtube_metadata._SafeYoutubeDL")
    def test_unsafe_thumbnail_url_is_omitted(
        self,
        youtube_dl_class: MagicMock,
    ) -> None:
        youtube_dl_class.return_value.__enter__.return_value.extract_info.return_value = {
            "extractor_key": "Youtube",
            "title": "A test video",
            "thumbnail": "https://evil.example/thumbnail.jpg",
            "duration": 120,
            "formats": [
                {
                    "format_id": "22",
                    "ext": "mp4",
                    "height": 720,
                    "vcodec": "avc1",
                    "acodec": "mp4a",
                    "filesize": 1000,
                }
            ],
        }

        options = _extract_options("https://youtube.com/watch?v=abc")

        self.assertIsNone(options.thumbnail_url)

    @patch("app.integrations.youtube_metadata._SafeYoutubeDL")
    def test_extraction_groups_similar_formats_by_largest_estimate(
        self,
        youtube_dl_class: MagicMock,
    ) -> None:
        youtube_dl_class.return_value.__enter__.return_value.extract_info.return_value = {
            "extractor_key": "Youtube",
            "title": "Grouped formats",
            "duration": 120,
            "formats": [
                {
                    "format_id": "video-small",
                    "ext": "mp4",
                    "height": 720,
                    "vcodec": "avc1",
                    "acodec": "mp4a",
                    "filesize": 2_000_000,
                },
                {
                    "format_id": "audio-m4a-small",
                    "ext": "m4a",
                    "vcodec": "none",
                    "acodec": "mp4a",
                    "filesize": 500_000,
                },
                {
                    "format_id": "video-large",
                    "ext": "mp4",
                    "height": 720,
                    "vcodec": "av01",
                    "acodec": "mp4a",
                    "filesize": 5_000_000,
                },
                {
                    "format_id": "audio-m4a-large",
                    "ext": "m4a",
                    "vcodec": "none",
                    "acodec": "opus",
                    "filesize": 1_000_000,
                },
            ],
        }

        options = _extract_options("https://youtube.com/watch?v=abc")

        self.assertEqual(
            [option.format_id for option in options.formats],
            ["video-large", "audio-m4a-large"],
        )
        self.assertEqual(
            [option.file_size_estimate_bytes for option in options.formats],
            [5_000_000, 1_000_000],
        )

    @patch("app.integrations.youtube_metadata._SafeYoutubeDL")
    def test_rejects_content_over_duration_limit(
        self,
        youtube_dl_class: MagicMock,
    ) -> None:
        youtube_dl_class.return_value.__enter__.return_value.extract_info.return_value = {
            "extractor_key": "Youtube",
            "title": "Long video",
            "duration": MAX_CONTENT_DURATION_SECONDS + 1,
            "formats": [],
        }

        with self.assertRaises(OverflowError):
            _extract_options("https://youtube.com/watch?v=abc")

    @patch("app.integrations.youtube_metadata._SafeYoutubeDL")
    def test_rejects_formats_over_estimated_size_limit(
        self,
        youtube_dl_class: MagicMock,
    ) -> None:
        youtube_dl_class.return_value.__enter__.return_value.extract_info.return_value = {
            "extractor_key": "Youtube",
            "title": "Large video",
            "duration": 120,
            "formats": [
                {
                    "format_id": "large",
                    "ext": "mp4",
                    "vcodec": "avc1",
                    "acodec": "mp4a",
                    "filesize": MAX_CONTENT_SIZE_BYTES + 1,
                }
            ],
        }

        with self.assertRaises(_ContentTooLargeError):
            _extract_options("https://youtube.com/watch?v=abc")

    @patch("app.integrations.youtube_options_adapter.subprocess.run")
    def test_analysis_worker_receives_url_via_stdin_not_arguments(
        self,
        run: MagicMock,
    ) -> None:
        url = "https://youtube.com/watch?v=abc"
        worker_data = {
            "title": "A test video",
            "duration_seconds": 30,
            "max_estimated_size_bytes": MAX_CONTENT_SIZE_BYTES,
            "formats": [
                {
                    "format_id": "22",
                    "extension": "mp4",
                    "resolution": "720p",
                    "file_size_estimate_bytes": 1000,
                    "has_video": True,
                    "has_audio": True,
                }
            ],
        }
        run.return_value = CompletedProcess(
            args=[],
            returncode=0,
            stdout=json.dumps({"success": True, "data": worker_data}),
            stderr="",
        )

        result = get_youtube_options(url)

        self.assertTrue(result.is_success())
        self.assertEqual(result.data.title, "A test video")
        command = run.call_args.args[0]
        self.assertNotIn(url, command)
        self.assertIn("app.integrations.youtube_options_worker", command)
        self.assertEqual(json.loads(run.call_args.kwargs["input"]), {"url": url})

    @patch("app.integrations.youtube_options_adapter.subprocess.run")
    def test_worker_output_cannot_smuggle_provider_urls(
        self,
        run: MagicMock,
    ) -> None:
        run.return_value = CompletedProcess(
            args=[],
            returncode=0,
            stdout=json.dumps(
                {
                    "success": True,
                    "data": {
                        "title": "A test video",
                        "duration_seconds": 30,
                        "max_estimated_size_bytes": MAX_CONTENT_SIZE_BYTES,
                        "formats": [
                            {
                                "format_id": "22",
                                "extension": "mp4",
                                "resolution": "720p",
                                "file_size_estimate_bytes": 1000,
                                "has_video": True,
                                "has_audio": True,
                                "url": "https://private.example/secret",
                            }
                        ],
                    },
                }
            ),
            stderr="",
        )

        result = get_youtube_options("https://youtube.com/watch?v=abc")

        self.assertTrue(result.is_error())
        self.assertEqual(result.error, YoutubeOptionsIssue.INTERNAL_ERROR)

    @patch("app.integrations.youtube_options_adapter.subprocess.run")
    def test_worker_output_rejects_untrusted_thumbnail_host(
        self,
        run: MagicMock,
    ) -> None:
        run.return_value = CompletedProcess(
            args=[],
            returncode=0,
            stdout=json.dumps(
                {
                    "success": True,
                    "data": {
                        "title": "A test video",
                        "thumbnail_url": "https://evil.example/thumbnail.jpg",
                        "duration_seconds": 30,
                        "max_estimated_size_bytes": MAX_CONTENT_SIZE_BYTES,
                        "formats": [
                            {
                                "format_id": "22",
                                "extension": "mp4",
                                "resolution": "720p",
                                "file_size_estimate_bytes": 1000,
                                "has_video": True,
                                "has_audio": True,
                            }
                        ],
                    },
                }
            ),
            stderr="",
        )

        result = get_youtube_options("https://youtube.com/watch?v=abc")

        self.assertTrue(result.is_error())
        self.assertEqual(result.error, YoutubeOptionsIssue.INTERNAL_ERROR)

    @patch("app.integrations.youtube_options_adapter.subprocess.run")
    def test_analysis_timeout_returns_stable_failure(
        self,
        run: MagicMock,
    ) -> None:
        import subprocess

        run.side_effect = subprocess.TimeoutExpired(cmd="yt-dlp", timeout=25)

        result = get_youtube_options("https://youtube.com/watch?v=abc")

        self.assertTrue(result.is_error())
        self.assertEqual(result.error, YoutubeOptionsIssue.ANALYSIS_TIMEOUT)

    def test_concurrency_limit_is_enforced(self) -> None:
        self.assertTrue(_ANALYSIS_CONCURRENCY.acquire(blocking=False))
        try:
            result = get_youtube_options("https://youtube.com/watch?v=abc")
            self.assertTrue(result.is_error())
            self.assertEqual(result.error, YoutubeOptionsIssue.CONCURRENCY_LIMIT)
        finally:
            _ANALYSIS_CONCURRENCY.release()

    @patch("app.integrations.youtube_options_adapter.subprocess.run")
    @patch("app.integrations.youtube_network.socket.getaddrinfo")
    def test_unsupported_host_is_rejected_before_dns_or_worker_start(
        self,
        getaddrinfo: MagicMock,
        run: MagicMock,
    ) -> None:
        result = get_youtube_options("https://example.com/video")

        self.assertTrue(result.is_error())
        getaddrinfo.assert_not_called()
        run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
