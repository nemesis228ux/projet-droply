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


def _safe_exception_type(error: BaseException) -> str:
    error_type = type(error).__name__
    return (
        error_type
        if _SAFE_EXCEPTION_TYPE.fullmatch(error_type)
        else "UnexpectedError"
    )


def _diagnostic_code(error: Exception) -> str:
    if isinstance(error, _UnsupportedOutboundHostError):
        return error.diagnostic_code
    if isinstance(error, ValueError):
        value_error_code = _SAFE_VALUE_ERROR_CODES.get(str(error))
        if value_error_code:
            return value_error_code

    diagnostic_code = _safe_exception_type(error)
    cause = getattr(error, "cause", None)
    if isinstance(cause, BaseException):
        if isinstance(cause, _UnsupportedOutboundHostError):
            cause_code = cause.diagnostic_code
        else:
            cause_code = (
                _SAFE_VALUE_ERROR_CODES.get(str(cause))
                if isinstance(cause, ValueError)
                else None
            )
        diagnostic_code += f"_{cause_code or _safe_exception_type(cause)}"
    elif isinstance(cause, str):
        diagnostic_code += "_TextCause"
    return diagnostic_code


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
