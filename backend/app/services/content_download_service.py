from app.common.business_error import AppError, AppErrorType
from app.common.constants.messages import Messages
from app.common.constants.services_names import ServicesNames
from app.common.utils.content_link_validation import (
    ContentLinkValidationIssue,
    ContentSource,
    classify_content_link,
)
from app.integrations.youtube_download_adapter import (
    YoutubeDownloadArtifact,
    download_youtube_video,
)
from app.integrations.youtube_options_models import YoutubeDownloadIssue
from app.services import ServiceResult


class ContentDownloadService:
    @staticmethod
    def download(
        url: str,
        format_id: str,
    ) -> ServiceResult[YoutubeDownloadArtifact, AppError]:
        validation = classify_content_link(url)
        if validation.is_error():
            return ContentDownloadService._validation_failure(validation.error)

        if validation.data != ContentSource.YOUTUBE:
            return ContentDownloadService._failure(
                Messages.UNSUPPORTED_CONTENT_SOURCE,
                AppErrorType.BAD_REQUEST,
                400,
            )

        result = download_youtube_video(url, format_id)
        if result.is_error():
            return ContentDownloadService._download_failure(result.error)

        return ServiceResult.service_success(
            data=result.data,
            service_name=ServicesNames.CONTENT_DOWNLOAD,
        )

    @staticmethod
    def _validation_failure(
        issue: ContentLinkValidationIssue,
    ) -> ServiceResult[YoutubeDownloadArtifact, AppError]:
        if issue == ContentLinkValidationIssue.UNSUPPORTED_SOURCE:
            return ContentDownloadService._failure(
                Messages.UNSUPPORTED_CONTENT_SOURCE,
                AppErrorType.BAD_REQUEST,
                400,
            )
        return ContentDownloadService._failure(
            Messages.INVALID_CONTENT_LINK,
            AppErrorType.VALIDATION_ERROR,
            422,
        )

    @staticmethod
    def _download_failure(
        issue: YoutubeDownloadIssue,
) -> ServiceResult[YoutubeDownloadArtifact, AppError]:
        failures = {
            YoutubeDownloadIssue.CONTENT_TOO_LONG: (
                Messages.CONTENT_OPTIONS_TOO_LONG,
                AppErrorType.BAD_REQUEST,
                413,
            ),
            YoutubeDownloadIssue.CONTENT_TOO_LARGE: (
                Messages.CONTENT_DOWNLOAD_TOO_LARGE,
                AppErrorType.BAD_REQUEST,
                413,
            ),
            YoutubeDownloadIssue.FORMAT_UNAVAILABLE: (
                Messages.CONTENT_DOWNLOAD_FORMAT_UNAVAILABLE,
                AppErrorType.BAD_REQUEST,
                400,
            ),
            YoutubeDownloadIssue.CONCURRENCY_LIMIT: (
                Messages.CONTENT_DOWNLOAD_BUSY,
                AppErrorType.UNKNOWN_ERROR,
                503,
            ),
            YoutubeDownloadIssue.DOWNLOAD_TIMEOUT: (
                Messages.CONTENT_DOWNLOAD_TIMEOUT,
                AppErrorType.UNKNOWN_ERROR,
                504,
            ),
            YoutubeDownloadIssue.FFMPEG_UNAVAILABLE: (
                Messages.CONTENT_DOWNLOAD_FFMPEG_UNAVAILABLE,
                AppErrorType.UNKNOWN_ERROR,
                503,
            ),
            YoutubeDownloadIssue.INTERNAL_ERROR: (
                Messages.INTERNAL_SERVER_ERROR,
                AppErrorType.UNKNOWN_ERROR,
                500,
            ),
        }
        message, error_type, status_code = failures.get(
            issue,
            (
                Messages.CONTENT_DOWNLOAD_UNAVAILABLE,
                AppErrorType.UNKNOWN_ERROR,
                502,
            ),
        )
        return ContentDownloadService._failure(message, error_type, status_code)

    @staticmethod
    def _failure(
        message: str,
        error_type: AppErrorType,
        status_code: int,
    ) -> ServiceResult[YoutubeDownloadArtifact, AppError]:
        return ServiceResult.service_failure(
            error=AppError(error_type=error_type, error_message=message),
            status_code=status_code,
            service_name=ServicesNames.CONTENT_DOWNLOAD,
        )
