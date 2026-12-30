from pathlib import Path
from uuid import UUID

from app.config import UPLOAD_DIR
from app.schemas import MediaType

EXTENSIONS = {MediaType.PDF: ".pdf", MediaType.PNG: ".png", MediaType.JPEG: ".jpg"}


def _path(review_id: UUID, media_type: MediaType) -> Path:
    # Named by ID, so the name sent by the client never reaches the file system.
    return UPLOAD_DIR / f"{review_id}{EXTENSIONS[media_type]}"


def save_upload(review_id: UUID, media_type: MediaType, content: bytes) -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    _path(review_id, media_type).write_bytes(content)


def delete_upload(review_id: UUID, media_type: MediaType) -> None:
    _path(review_id, media_type).unlink(missing_ok=True)
