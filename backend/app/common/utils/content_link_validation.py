import ipaddress
import re
from enum import Enum
from urllib.parse import urlsplit

from app.common.app_result import GenericAppResult

MAX_CONTENT_LINK_LENGTH = 2048
_SUPPORTED_HOSTS = {
    "youtube.com": "youtube",
    "youtu.be": "youtube",
    "vimeo.com": "vimeo",
}


class ContentSource(str, Enum):
    YOUTUBE = "youtube"
    VIMEO = "vimeo"


class ContentLinkValidationIssue(str, Enum):
    INVALID_URL = "invalid_url"
    UNSUPPORTED_SOURCE = "unsupported_source"


def _has_valid_url_text(url: str) -> bool:
    return bool(url) and len(url) <= MAX_CONTENT_LINK_LENGTH and "\\" not in url and not any(
        ord(character) <= 0x20 or ord(character) == 0x7F for character in url
    )


def _normalize_valid_hostname(hostname: str) -> str | None:
    try:
        normalized_host = hostname.encode("idna").decode("ascii").lower().rstrip(".")
    except UnicodeError:
        return None

    if (
        not normalized_host
        or len(normalized_host) > 253
        or ".." in normalized_host
        or any(
            not label
            or len(label) > 63
            or not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?", label)
            for label in normalized_host.split(".")
        )
    ):
        return None

    try:
        ipaddress.ip_address(normalized_host)
    except ValueError:
        return normalized_host
    return None


def _get_valid_hostname(url: str) -> str | None:
    try:
        parsed_url = urlsplit(url)
        hostname = parsed_url.hostname
        port = parsed_url.port
    except ValueError:
        return None

    if (
        parsed_url.scheme.lower() != "https"
        or not hostname
        or parsed_url.username is not None
        or parsed_url.password is not None
        or (port is not None and port != 443)
    ):
        return None

    return _normalize_valid_hostname(hostname)


def classify_content_link(
    url: str,
) -> GenericAppResult[ContentSource, ContentLinkValidationIssue]:
    if not _has_valid_url_text(url):
        return GenericAppResult.failure(ContentLinkValidationIssue.INVALID_URL)

    normalized_host = _get_valid_hostname(url)
    if normalized_host is None:
        return GenericAppResult.failure(ContentLinkValidationIssue.INVALID_URL)

    for domain, source in _SUPPORTED_HOSTS.items():
        if normalized_host == domain or normalized_host.endswith(f".{domain}"):
            return GenericAppResult.success(ContentSource(source))

    return GenericAppResult.failure(ContentLinkValidationIssue.UNSUPPORTED_SOURCE)
