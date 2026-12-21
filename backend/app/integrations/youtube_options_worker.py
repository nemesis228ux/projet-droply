import json
import re
import sys

from app.integrations.youtube_metadata import extract_youtube_options, options_to_dict
from app.integrations.youtube_network import _UnsupportedOutboundHostError
from app.integrations.youtube_options_models import (
    YoutubeOptionsIssue,
    _ContentTooLargeError,
)

_SAFE_EXCEPTION_TYPE = re.compile(r"[A-Za-z][A-Za-z0-9_]{0,47}")
_SAFE_VALUE_ERROR_CODES = {
    "Unsupported outbound URL.": "UnsupportedOutboundURL",
    "Unsupported outbound host.": "UnsupportedOutboundHost",
    "Unsupported outbound request method.": "UnsupportedOutboundMethod",
}
_HTTP_ERROR_STATUS = re.compile(r"\bHTTP Error ([1-5]\d{2})\b", re.IGNORECASE)
_SAFE_PROVIDER_ERROR_PATTERNS = (
    (
        "YouTubeBotChallenge",
        re.compile(r"(?:not a bot|automated queries)", re.IGNORECASE),
    ),
    (
        "YouTubeSignInRequired",
        re.compile(r"\bsign in to confirm\b", re.IGNORECASE),
    ),
    (
        "YouTubeGeoRestricted",
        re.compile(r"\bnot available in your (?:country|region)\b", re.IGNORECASE),
    ),
    (
        "YouTubeContentUnavailable",
        re.compile(r"\b(?:video|content) (?:is )?unavailable\b", re.IGNORECASE),
    ),
    (
        "NetworkTimeout",
        re.compile(r"\b(?:timed out|timeout)\b", re.IGNORECASE),
    ),
    (
        "DNSResolutionError",
        re.compile(
            r"(?:name or service not known|temporary failure in name resolution|"
            r"getaddrinfo failed)",
            re.IGNORECASE,
        ),
    ),
)


def _safe_exception_type(error: BaseException) -> str:
    error_type = type(error).__name__
    return (
        error_type
        if _SAFE_EXCEPTION_TYPE.fullmatch(error_type)
        else "UnexpectedError"
    )


def _provider_message_code(error: BaseException) -> str | None:
    message = getattr(error, "orig_msg", None)
    if not isinstance(message, str):
        return None

    status_match = _HTTP_ERROR_STATUS.search(message)
    if status_match:
        return f"HTTPStatus{status_match.group(1)}"

    for code, pattern in _SAFE_PROVIDER_ERROR_PATTERNS:
        if pattern.search(message):
            return code
    return None


def _nested_exception(error: BaseException) -> BaseException | None:
    cause = getattr(error, "cause", None)
    if isinstance(cause, BaseException):
        return cause

    exc_info = getattr(error, "exc_info", None)
    if (
        isinstance(exc_info, tuple)
        and len(exc_info) > 1
        and isinstance(exc_info[1], BaseException)
        and exc_info[1] is not error
    ):
        return exc_info[1]

    for name in ("__cause__", "__context__"):
        nested = getattr(error, name, None)
        if isinstance(nested, BaseException) and nested is not error:
            return nested
    return None


def _diagnostic_code(
    error: Exception,
    seen: set[int] | None = None,
) -> str:
    if seen is None:
        seen = set()
    if id(error) in seen or len(seen) >= 5:
        return _safe_exception_type(error)
    seen.add(id(error))

    if isinstance(error, _UnsupportedOutboundHostError):
        return error.diagnostic_code
    if isinstance(error, ValueError):
        value_error_code = _SAFE_VALUE_ERROR_CODES.get(str(error))
        if value_error_code:
            return value_error_code

    error_type = _safe_exception_type(error)
    provider_code = _provider_message_code(error)
    if provider_code:
        return f"{error_type}_{provider_code}"

    nested = _nested_exception(error)
    if nested is not None:
        return f"{error_type}_{_diagnostic_code(nested, seen)}"

    cause = getattr(error, "cause", None)
    return f"{error_type}_TextCause" if isinstance(cause, str) else error_type


def _run_worker() -> None:
    try:
        request = json.load(sys.stdin)
        url = request.get("url") if isinstance(request, dict) else None
        if not isinstance(url, str):
            raise ValueError("Invalid input.")
        options = extract_youtube_options(url)
        result = {"success": True, "data": options_to_dict(options)}
    except OverflowError:
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_TOO_LONG.value,
        }
    except _ContentTooLargeError:
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_TOO_LARGE.value,
        }
    except Exception as error:
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value,
            "diagnostic_code": _diagnostic_code(error),
        }
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    _run_worker()
