from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from app.config import DOCUMENT_URL_SECONDS, UPLOAD_URL_SECONDS, Settings
from app.errors import UploadNotFoundError
from app.providers.aws_s3 import S3Bucket
from app.schemas import DocumentLink, MediaType, UploadTicket


class DocumentStorage:
    """Clients can write only to incoming/. Reviewed files are kept under documents/."""

    def __init__(self, settings: Settings) -> None:
        self._bucket = S3Bucket(settings)

    def create_upload(self, media_type: MediaType, size: int) -> UploadTicket:
        upload_id = uuid4()
        expires_at = datetime.now(UTC) + timedelta(seconds=UPLOAD_URL_SECONDS)
        signed_headers = {"Content-Type": media_type.value, "Content-Length": str(size)}
        return UploadTicket(
            upload_id=upload_id,
            url=self._bucket.presign(
                "PUT", _incoming_key(upload_id), UPLOAD_URL_SECONDS, signed_headers
            ),
            headers={"Content-Type": media_type.value},
            expires_at=expires_at,
        )

    def read_upload(self, upload_id: UUID) -> tuple[bytes, MediaType]:
        stored = self._bucket.get(_incoming_key(upload_id))
        if stored is None:
            raise UploadNotFoundError("No uploaded file has this ID; upload the file first")
        content, content_type = stored
        return content, MediaType(content_type)

    def delete_upload(self, upload_id: UUID) -> None:
        self._bucket.delete(_incoming_key(upload_id))

    def save_document(self, review_id: UUID, media_type: MediaType, content: bytes) -> None:
        self._bucket.put(_document_key(review_id), content, media_type.value)

    def create_document_link(self, review_id: UUID) -> DocumentLink:
        expires_at = datetime.now(UTC) + timedelta(seconds=DOCUMENT_URL_SECONDS)
        return DocumentLink(
            url=self._bucket.presign("GET", _document_key(review_id), DOCUMENT_URL_SECONDS),
            expires_at=expires_at,
        )

    def delete_document(self, review_id: UUID) -> None:
        self._bucket.delete(_document_key(review_id))


def _incoming_key(upload_id: UUID) -> str:
    return f"incoming/{upload_id}"


def _document_key(review_id: UUID) -> str:
    return f"documents/{review_id}"
