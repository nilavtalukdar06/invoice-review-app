import logging
from collections.abc import Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import CurrentUser
from app.config import Settings, get_settings
from app.database import get_session
from app.errors import (
    DocumentRejectedError,
    ProviderError,
    ReviewExistsError,
    ReviewInputError,
    ReviewStateError,
    UploadNotFoundError,
)
from app.invoices import service
from app.schemas import (
    CorrectionDraft,
    CorrectionEmail,
    DecisionRequest,
    DocumentLink,
    DocumentReview,
    GLAccountRequest,
    ReviewRequest,
    UploadRequest,
    UploadTicket,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/invoices", tags=["invoices"])

DatabaseSession = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]


@router.get("")
def list_invoices(user: CurrentUser, session: DatabaseSession) -> list[DocumentReview]:
    return service.list_reviews(session, user.id)


@router.post("/uploads", status_code=status.HTTP_201_CREATED)
def create_upload(request: UploadRequest, settings: AppSettings) -> UploadTicket:
    return service.create_upload(request, settings)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_invoice(
    request: ReviewRequest, user: CurrentUser, session: DatabaseSession, settings: AppSettings
) -> DocumentReview:
    try:
        return service.create_review(session, user.id, request, settings)
    except UploadNotFoundError as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(error)) from error
    except ReviewExistsError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from error
    except DocumentRejectedError as error:
        raise HTTPException(422, str(error)) from error
    except ProviderError as error:
        logger.exception("Document processing failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error


@router.get("/{review_id}/file")
def get_invoice_file(
    review_id: UUID, user: CurrentUser, session: DatabaseSession, settings: AppSettings
) -> DocumentLink:
    link = service.get_document_link(session, user.id, review_id, settings)
    if link is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document review not found")
    return link


@router.post("/{review_id}/decision")
def decide(
    review_id: UUID, request: DecisionRequest, user: CurrentUser, session: DatabaseSession
) -> DocumentReview:
    return _run(lambda: service.decide(session, user.id, review_id, request))


@router.post("/{review_id}/reopen")
def reopen(review_id: UUID, user: CurrentUser, session: DatabaseSession) -> DocumentReview:
    return _run(lambda: service.reopen(session, user.id, review_id))


@router.put("/{review_id}/gl-account")
def change_gl_account(
    review_id: UUID, request: GLAccountRequest, user: CurrentUser, session: DatabaseSession
) -> DocumentReview:
    return _run(lambda: service.change_gl_account(session, user.id, review_id, request))


@router.get("/{review_id}/correction-email")
def get_correction_draft(
    review_id: UUID, user: CurrentUser, session: DatabaseSession
) -> CorrectionDraft:
    return _run(lambda: service.get_correction_draft(session, user.id, review_id))


@router.post("/{review_id}/correction-email")
def record_correction_email(
    review_id: UUID, email: CorrectionEmail, user: CurrentUser, session: DatabaseSession
) -> DocumentReview:
    return _run(lambda: service.record_correction_email(session, user.id, review_id, email))


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_invoice(
    review_id: UUID, user: CurrentUser, session: DatabaseSession, settings: AppSettings
) -> None:
    try:
        deleted = service.delete_review(session, user.id, review_id, settings)
    except ProviderError as error:
        logger.exception("Document deletion failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document review not found")


def _run[T](action: Callable[[], T | None]) -> T:
    try:
        result = action()
    except ReviewStateError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from error
    except ReviewInputError as error:
        raise HTTPException(422, str(error)) from error
    if result is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document review not found")
    return result
