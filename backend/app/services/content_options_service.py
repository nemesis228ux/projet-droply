from app.common.business_error import AppError, AppErrorType
from app.common.constants.messages import Messages
from app.common.constants.services_names import ServicesNames
from app.common.utils.content_link_validation import (
    ContentLinkValidationIssue,
    ContentSource,
    classify_content_link,
)
from app.integrations.youtube_options_adapter import (
    YoutubeOptionsIssue,
    get_youtube_options,
)
from app.schemas.content_link import (
    ContentFormatOption,
    ContentOptionsResponse,
)
from app.services import ServiceResult


class ContentOptionsService:
    @staticmethod
    def analyze(
        url: str,
    ) -> ServiceResult[ContentOptionsResponse, AppError]:
        validation = classify_content_link(url)
        if validation.is_error():
            if validation.error == ContentLinkValidationIssue.UNSUPPORTED_SOURCE:
                return ContentOptionsService._failure(
                    Messages.UNSUPPORTED_CONTENT_SOURCE,
                    AppErrorType.BAD_REQUEST,
                    400,
                )
            return ContentOptionsService._failure(
                Messages.INVALID_CONTENT_LINK,
                AppErrorType.VALIDATION_ERROR,
                422,
            )

        if validation.data != ContentSource.YOUTUBE:
            return ContentOptionsService._failure(
                Messages.UNSUPPORTED_CONTENT_SOURCE,
                AppErrorType.BAD_REQUEST,
                400,
            )

        result = get_youtube_options(url)
        if result.is_error():
            if result.error == YoutubeOptionsIssue.CONTENT_TOO_LONG:
                return ContentOptionsService._failure(
                    Messages.CONTENT_OPTIONS_TOO_LONG,
                    AppErrorType.BAD_REQUEST,
                    413,
                )
            if result.error == YoutubeOptionsIssue.CONTENT_TOO_LARGE:
                return ContentOptionsService._failure(
                    Messages.CONTENT_OPTIONS_TOO_LARGE,
                    AppErrorType.BAD_REQUEST,
                    413,
                )
            if result.error == YoutubeOptionsIssue.CONCURRENCY_LIMIT:
                return ContentOptionsService._failure(
                    Messages.CONTENT_OPTIONS_BUSY,
                    AppErrorType.UNKNOWN_ERROR,
                    503,
                )
            if result.error == YoutubeOptionsIssue.ANALYSIS_TIMEOUT:
                return ContentOptionsService._failure(
                    Messages.CONTENT_OPTIONS_TIMEOUT,
                    AppErrorType.UNKNOWN_ERROR,
                    504,
                )
            if result.error == YoutubeOptionsIssue.INTERNAL_ERROR:
                return ContentOptionsService._failure(
                    Messages.INTERNAL_SERVER_ERROR,
                    AppErrorType.UNKNOWN_ERROR,
                    500,
                )
            return ContentOptionsService._failure(
                Messages.CONTENT_OPTIONS_UNAVAILABLE,
                AppErrorType.UNKNOWN_ERROR,
                502,
            )

        options = result.data
        return ServiceResult.service_success(
            data=ContentOptionsResponse(
                source=ContentSource.YOUTUBE,
                title=options.title,
                thumbnail_url=options.thumbnail_url,
                duration_seconds=options.duration_seconds,
                max_estimated_size_bytes=options.max_estimated_size_bytes,
                formats=[
                    ContentFormatOption(
                        format_id=item.format_id,
                        extension=item.extension,
                        resolution=item.resolution,
                        file_size_estimate_bytes=item.file_size_estimate_bytes,
                        has_video=item.has_video,
                        has_audio=item.has_audio,
                    )
                    for item in options.formats
                ],
            ),
            service_name=ServicesNames.CONTENT_OPTIONS,
        )

    @staticmethod
    def _failure(
        message: str,
        error_type: AppErrorType,
        status_code: int,
    ) -> ServiceResult[ContentOptionsResponse, AppError]:
        return ServiceResult.service_failure(
            error=AppError(error_type=error_type, error_message=message),
            status_code=status_code,
            service_name=ServicesNames.CONTENT_OPTIONS,
        )
