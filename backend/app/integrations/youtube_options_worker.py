import json
import re
import sys

from app.integrations.youtube_metadata import extract_youtube_options, options_to_dict
from app.integrations.youtube_options_models import (
    YoutubeOptionsIssue,
    _ContentTooLargeError,
)

_SAFE_DIAGNOSTIC_CODE = re.compile(r"[A-Za-z][A-Za-z0-9_]{0,63}")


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
        error_type = type(error).__name__
        result = {
            "success": False,
            "issue": YoutubeOptionsIssue.CONTENT_UNAVAILABLE.value,
            "diagnostic_code": (
                error_type
                if _SAFE_DIAGNOSTIC_CODE.fullmatch(error_type)
                else "UnexpectedError"
            ),
        }
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    _run_worker()
