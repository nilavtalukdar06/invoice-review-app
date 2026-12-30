import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import MAX_UPLOAD_BYTES, Settings, get_settings
from app.database import get_session
from app.errors import DocumentRejectedError, ProviderError
from app.invoices import service
from app.schemas import DocumentReview, MediaType

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/invoices", tags=["invoices"])

DatabaseSession = Annotated[Session, Depends(get_session)]

SIGNATURES = {
    MediaType.PDF: b"%PDF-",
    MediaType.PNG: b"\x89PNG\r\n\x1a\n",
    MediaType.JPEG: b"\xff\xd8\xff",
}


@router.get("")
def list_invoices(session: DatabaseSession) -> list[DocumentReview]:
    return service.list_reviews(session)


@router.post("", status_code=status.HTTP_201_CREATED)
def upload_invoice(
    file: UploadFile,
    session: DatabaseSession,
    settings: Annotated[Settings, Depends(get_settings)],
) -> DocumentReview:
    content, media_type = _read_upload(file)
    try:
        return service.create_review(
            session, content, file.filename or "document", media_type, settings
        )
    except DocumentRejectedError as error:
        raise HTTPException(422, str(error)) from error
    except ProviderError as error:
        logger.exception("Document processing failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_invoice(review_id: UUID, session: DatabaseSession) -> None:
    if not service.delete_review(session, review_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document review not found")


def _read_upload(file: UploadFile) -> tuple[bytes, MediaType]:
    try:
        media_type = MediaType(file.content_type or "")
    except ValueError:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "The file must be a PDF, PNG or JPEG"
        ) from None

    content = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "The file is larger than 4 MB")
    # The declared type comes from the client, so check it before paying for a model call.
    if not content.startswith(SIGNATURES[media_type]):
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            f"The file content does not match {media_type}",
        )
    return content, media_type
