import asyncio
import re
from collections.abc import AsyncIterator
from urllib.parse import quote

from fastapi import APIRouter, Response
from starlette.background import BackgroundTask
from starlette.responses import StreamingResponse

from app.common.business_error import AppError
from app.common.constants.api_tags import ApiTags
from app.schemas.content_link import (
    ContentDownloadRequest,
    ContentLinkValidationRequest,
    ContentLinkValidationResponse,
    ContentOptionsResponse,
)
from app.schemas.shared.api_base_response import ApiBaseResponse
from app.integrations.youtube_download_adapter import YoutubeDownloadArtifact
from app.services.content_download_service import ContentDownloadService
from app.services.content_options_service import ContentOptionsService
from app.services.content_link_validation_service import ContentLinkValidationService

router = APIRouter(tags=[ApiTags.CONTENT_LINKS])


@router.post(
    "/content-links/validate",
    response_model=ApiBaseResponse[ContentLinkValidationResponse, AppError],
)
async def validate_content_link(
    request: ContentLinkValidationRequest,
    response: Response,
) -> ApiBaseResponse[ContentLinkValidationResponse, AppError]:
    result = ContentLinkValidationService.validate(request.url)
    return result.to_HTTP_api_base_response(response)


@router.post(
    "/content-links/options",
    response_model=ApiBaseResponse[ContentOptionsResponse, AppError],
)
def get_content_options(
    request: ContentLinkValidationRequest,
    response: Response,
) -> ApiBaseResponse[ContentOptionsResponse, AppError]:
    result = ContentOptionsService.analyze(request.url)
    return result.to_HTTP_api_base_response(response)


async def _stream_download_artifact(
    artifact: YoutubeDownloadArtifact,
) -> AsyncIterator[bytes]:
    try:
        with artifact.path.open("rb") as downloaded_file:
            while chunk := await asyncio.to_thread(downloaded_file.read, 64 * 1024):
                yield chunk
    finally:
        artifact.cleanup()


@router.post("/content-links/download", response_model=None)
def download_content(
    request: ContentDownloadRequest,
    response: Response,
) -> Response:
    result = ContentDownloadService.download(request.url, request.format_id)
    if result.is_error():
        return result.to_HTTP_api_base_response(response)

    artifact = result.data
    fallback_filename = re.sub(r"[^A-Za-z0-9._-]", "_", artifact.filename)
    content_disposition = (
        f'attachment; filename="{fallback_filename}"; '
        f"filename*=UTF-8''{quote(artifact.filename, safe='')}"
    )
    return StreamingResponse(
        _stream_download_artifact(artifact),
        media_type=artifact.media_type,
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": content_disposition,
            "Content-Length": str(artifact.size_bytes),
            "X-Content-Type-Options": "nosniff",
        },
        background=BackgroundTask(artifact.cleanup),
    )
