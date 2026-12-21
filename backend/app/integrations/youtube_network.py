import http.client
import ipaddress
import re
import socket
import urllib.request
from urllib.parse import urlsplit

from yt_dlp import YoutubeDL
from yt_dlp.networking._urllib import UrllibRH

from app.integrations.youtube_options_models import MAX_CONTENT_SIZE_BYTES

MAX_METADATA_RESPONSE_BYTES = 10 * 1024 * 1024
_YOUTUBE_OUTBOUND_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "youtubei.googleapis.com",
    "manifest.googlevideo.com",
}
_SAFE_DIAGNOSTIC_HOST_ROOTS = (
    "youtube.com",
    "googlevideo.com",
    "googleapis.com",
    "youtu.be",
)
_DNS_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?")


class _UnsupportedOutboundHostError(ValueError):
    def __init__(self, hostname: str) -> None:
        labels = hostname.split(".")
        is_provider_host = any(
            hostname == root or hostname.endswith(f".{root}")
            for root in _SAFE_DIAGNOSTIC_HOST_ROOTS
        )
        is_safe_hostname = (
            len(hostname) <= 72
            and all(_DNS_LABEL.fullmatch(label) for label in labels)
        )
        safe_hostname = (
            hostname.replace("-", "_").replace(".", "_")
            if is_provider_host and is_safe_hostname
            else "OtherOutboundHost"
        )
        self.diagnostic_code = f"UnsupportedOutboundHost_{safe_hostname}"
        super().__init__("Unsupported outbound host.")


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

    if (
        normalized_host not in _YOUTUBE_OUTBOUND_HOSTS
        and not normalized_host.endswith(".googlevideo.com")
    ):
        raise _UnsupportedOutboundHostError(normalized_host)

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
        requested = (
            remaining + 1
            if size is None or size < 0
            else min(size, remaining + 1)
        )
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


class _PinnedHTTPSHandler(urllib.request.HTTPSHandler):
    def https_open(self, request):
        return self.do_open(
            _PinnedHTTPSConnection,
            request,
            context=self._context,
        )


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


class _SafeYoutubeDL(YoutubeDL):
    def build_request_director(self, handlers, preferences=None):
        return super().build_request_director([_SafeUrllibRH], preferences)
