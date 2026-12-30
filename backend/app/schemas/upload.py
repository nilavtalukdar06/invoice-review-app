from datetime import datetime
from uuid import UUID

from pydantic import Field

from app.config import MAX_UPLOAD_BYTES
from app.schemas.common import MediaType, Schema


class UploadRequest(Schema):
    media_type: MediaType
    size: int = Field(gt=0, le=MAX_UPLOAD_BYTES, description="Exact file size in bytes")


class UploadTicket(Schema):
    """Permission to PUT one file straight to S3."""

    upload_id: UUID
    url: str
    headers: dict[str, str] = Field(description="Send these headers with the PUT")
    expires_at: datetime


class DocumentLink(Schema):
    """Permission to GET one stored file straight from S3."""

    url: str
    expires_at: datetime


class ReviewRequest(Schema):
    upload_id: UUID
    file_name: str = Field(min_length=1, max_length=255)
