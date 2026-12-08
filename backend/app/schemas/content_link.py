from pydantic import BaseModel, ConfigDict, Field

from app.common.utils.content_link_validation import (
    MAX_CONTENT_LINK_LENGTH,
    ContentSource,
)


class ContentLinkValidationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    url: str = Field(min_length=1, max_length=MAX_CONTENT_LINK_LENGTH)


class ContentLinkValidationResponse(BaseModel):
    source: ContentSource
    analysis_available: bool = False
    message: str
