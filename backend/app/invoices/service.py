import logging
from collections.abc import Callable
from uuid import UUID

from sqlalchemy.orm import Session

from app.config import NORTHSTAR_POLICY, Settings
from app.errors import DocumentRejectedError, ProviderError, ReviewExistsError
from app.invoices.repository import DocumentReviewRepository
from app.invoices.storage import DocumentStorage
from app.invoices.validation import check_duplicate, validate_document
from app.pipelines.classification import classify_document
from app.providers.azure_document_intelligence import AzureDocumentExtractor, map_result
from app.providers.openai_gl_suggestion import suggest_gl_account
from app.schemas import (
    DocumentReview,
    MediaType,
    ProcessedDocument,
    ReviewRequest,
    UploadRequest,
    UploadTicket,
)

logger = logging.getLogger(__name__)

SIGNATURES = {
    MediaType.PDF: b"%PDF-",
    MediaType.PNG: b"\x89PNG\r\n\x1a\n",
    MediaType.JPEG: b"\xff\xd8\xff",
}


def process_document(
    content: bytes, media_type: MediaType, settings: Settings
) -> ProcessedDocument:
    document_type = classify_document(content, media_type, settings)
    raw = AzureDocumentExtractor(settings).analyze(content, document_type)
    extracted = map_result(raw, document_type)
    normalized = extracted.to_normalized()
    issues = validate_document(normalized, NORTHSTAR_POLICY)
    return ProcessedDocument(
        extracted=extracted,
        normalized=normalized,
        issues=issues,
        gl_suggestion=suggest_gl_account(normalized, settings),
    )


def list_reviews(session: Session) -> list[DocumentReview]:
    return DocumentReviewRepository(session).list_newest_first()


def create_upload(request: UploadRequest, settings: Settings) -> UploadTicket:
    return DocumentStorage(settings).create_upload(request.media_type, request.size)


def create_review(session: Session, request: ReviewRequest, settings: Settings) -> DocumentReview:
    """Process an uploaded file and store the review under the upload's ID."""
    repository = DocumentReviewRepository(session)
    storage = DocumentStorage(settings)
    review_id = request.upload_id
    if repository.exists(review_id):
        raise ReviewExistsError("This upload already has a review")
    session.rollback()  # Do not keep a transaction open while the providers work.

    content, media_type = storage.read_upload(review_id)
    try:
        # The type was declared by the client, so check it before paying for a model call.
        if not content.startswith(SIGNATURES[media_type]):
            raise DocumentRejectedError(f"The file content does not match {media_type}")
        result = process_document(content, media_type, settings)
    except DocumentRejectedError:
        _clean_up(storage.delete_upload, review_id)
        raise
    # After any other failure the upload stays, so the client can retry without a new upload.

    repository.lock_for_adding()
    earlier = [(review.file_name, review.normalized) for review in repository.list_newest_first()]
    result.issues.extend(check_duplicate(result.normalized, earlier))
    review = repository.add(review_id, request.file_name, media_type, result)
    try:
        # Store the bytes that were processed; the upload URL could still replace the upload.
        storage.save_document(review_id, media_type, content)
        session.commit()
    except Exception:
        _clean_up(storage.delete_document, review_id)
        raise
    _clean_up(storage.delete_upload, review_id)
    return review


def delete_review(session: Session, review_id: UUID, settings: Settings) -> bool:
    """Delete a review and its file. Return False if the review does not exist."""
    if not DocumentReviewRepository(session).delete(review_id):
        return False
    # Before the commit: if the file cannot be deleted, the row stays and the user can retry.
    DocumentStorage(settings).delete_document(review_id)
    session.commit()
    return True


def _clean_up(delete: Callable[[UUID], None], file_id: UUID) -> None:
    """Delete a leftover file without hiding the outcome of the request."""
    try:
        delete(file_id)
    except ProviderError:
        logger.exception("Could not delete leftover file %s", file_id)
