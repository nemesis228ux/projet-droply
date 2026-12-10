from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.common.utils.content_link_validation import (
    MAX_CONTENT_LINK_LENGTH,
    ContentSource,
)


class ContentLinkValidationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    url: str = Field(min_length=1, max_length=MAX_CONTENT_LINK_LENGTH)


class ContentDownloadRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    url: str = Field(min_length=1, max_length=MAX_CONTENT_LINK_LENGTH)
    format_id: str = Field(
        min_length=1,
        max_length=64,
        pattern=r"^[A-Za-z0-9._+-]+$",
    )


class ContentLinkValidationResponse(BaseModel):
    source: ContentSource
    analysis_available: bool = False
    message: str


class ContentFormatOption(BaseModel):
    model_config = ConfigDict(extra="forbid")

    format_id: str = Field(min_length=1, max_length=64)
    extension: Literal["mp4", "webm", "m4a", "3gp"]
    resolution: str | None = None
    file_size_estimate_bytes: int | None = Field(default=None, ge=1)
    has_video: bool
    has_audio: bool


class ContentOptionsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source: ContentSource
    title: str = Field(min_length=1, max_length=200)
    thumbnail_url: str | None = Field(default=None, max_length=MAX_CONTENT_LINK_LENGTH)
    duration_seconds: int | None = Field(default=None, ge=0, le=3600)
    max_estimated_size_bytes: int = Field(gt=0)
    formats: list[ContentFormatOption] = Field(min_length=1, max_length=30)
