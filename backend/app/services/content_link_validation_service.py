from app.common.business_error import AppError, AppErrorType
from app.common.constants.messages import Messages
from app.common.constants.services_names import ServicesNames
from app.common.utils.content_link_validation import (
    ContentLinkValidationIssue,
    classify_content_link,
)
from app.schemas.content_link import ContentLinkValidationResponse
from app.services import ServiceResult


class ContentLinkValidationService:
    @staticmethod
    def validate(
        url: str,
    ) -> ServiceResult[ContentLinkValidationResponse, AppError]:
        validation = classify_content_link(url)
        if validation.is_error():
            if validation.error == ContentLinkValidationIssue.UNSUPPORTED_SOURCE:
                return ServiceResult.service_failure(
                    error=AppError(
                        error_type=AppErrorType.BAD_REQUEST,
                        error_message=Messages.UNSUPPORTED_CONTENT_SOURCE,
                    ),
                    status_code=400,
                    service_name=ServicesNames.CONTENT_LINK_VALIDATION,
                )

            return ServiceResult.service_failure(
                error=AppError(
                    error_type=AppErrorType.VALIDATION_ERROR,
                    error_message=Messages.INVALID_CONTENT_LINK,
                ),
                status_code=422,
                service_name=ServicesNames.CONTENT_LINK_VALIDATION,
            )

        return ServiceResult.service_success(
            data=ContentLinkValidationResponse(
                source=validation.data,
                message=Messages.CONTENT_LINK_RECOGNIZED,
            ),
            service_name=ServicesNames.CONTENT_LINK_VALIDATION,
        )
