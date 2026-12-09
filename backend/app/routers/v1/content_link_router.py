from fastapi import APIRouter, Response

from app.common.business_error import AppError
from app.common.constants.api_tags import ApiTags
from app.schemas.content_link import (
    ContentLinkValidationRequest,
    ContentLinkValidationResponse,
)
from app.schemas.shared.api_base_response import ApiBaseResponse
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
