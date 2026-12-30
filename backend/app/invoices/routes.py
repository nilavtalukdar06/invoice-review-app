import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database import get_session
from app.errors import (
    DocumentRejectedError,
    ProviderError,
    ReviewExistsError,
    UploadNotFoundError,
)
from app.invoices import service
from app.schemas import DocumentReview, ReviewRequest, UploadRequest, UploadTicket

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/invoices", tags=["invoices"])

DatabaseSession = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]


@router.get("")
def list_invoices(session: DatabaseSession) -> list[DocumentReview]:
    return service.list_reviews(session)


@router.post("/uploads", status_code=status.HTTP_201_CREATED)
def create_upload(request: UploadRequest, settings: AppSettings) -> UploadTicket:
    return service.create_upload(request, settings)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_invoice(
    request: ReviewRequest, session: DatabaseSession, settings: AppSettings
) -> DocumentReview:
    try:
        return service.create_review(session, request, settings)
    except UploadNotFoundError as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(error)) from error
    except ReviewExistsError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from error
    except DocumentRejectedError as error:
        raise HTTPException(422, str(error)) from error
    except ProviderError as error:
        logger.exception("Document processing failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_invoice(review_id: UUID, session: DatabaseSession, settings: AppSettings) -> None:
    try:
        deleted = service.delete_review(session, review_id, settings)
    except ProviderError as error:
        logger.exception("Document deletion failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document review not found")
