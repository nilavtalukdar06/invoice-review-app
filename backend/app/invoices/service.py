import logging
from collections.abc import Callable
from uuid import UUID

from sqlalchemy.orm import Session

from app.config import NORTHSTAR_POLICY, Settings
from app.errors import DocumentRejectedError, ProviderError, ReviewExistsError
from app.invoices import review as rules
from app.invoices.correction_email import draft_correction_email
from app.invoices.repository import DocumentReviewRepository
from app.invoices.storage import DocumentStorage
from app.invoices.validation import check_duplicate, validate_document
from app.pipelines.classification import classify_document
from app.providers.azure_document_intelligence import AzureDocumentExtractor, map_result
from app.providers.openai_gl_suggestion import suggest_gl_account
from app.schemas import (
    CorrectionDraft,
    CorrectionEmail,
    DecisionRequest,
    DocumentLink,
    DocumentReview,
    GLAccountRequest,
    MediaType,
    ProcessedDocument,
    ReviewAction,
    ReviewActionType,
    ReviewRequest,
    ReviewStatus,
    UploadRequest,
    UploadTicket,
)

logger = logging.getLogger(__name__)

SIGNATURES = {
    MediaType.PDF: b"%PDF-",
    MediaType.PNG: b"\x89PNG\r\n\x1a\n",
    MediaType.JPEG: b"\xff\xd8\xff",
}

REPLACEABLE_STATUSES = {ReviewStatus.REJECTED, ReviewStatus.CORRECTION_REQUESTED}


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
    session.rollback()

    content, media_type = storage.read_upload(review_id)
    try:
        if not content.startswith(SIGNATURES[media_type]):
            raise DocumentRejectedError(f"The file content does not match {media_type}")
        result = process_document(content, media_type, settings)
    except DocumentRejectedError:
        _clean_up(storage.delete_upload, review_id)
        raise

    repository.lock_for_adding()
    # A corrected invoice often keeps the number of the one it replaces.
    earlier = [
        (review.file_name, review.normalized)
        for review in repository.list_newest_first()
        if review.status not in REPLACEABLE_STATUSES
    ]
    result.issues.extend(check_duplicate(result.normalized, earlier))
    review = repository.add(review_id, request.file_name, media_type, result)
    try:
        storage.save_document(review_id, media_type, content)
        session.commit()
    except Exception:
        _clean_up(storage.delete_document, review_id)
        raise
    _clean_up(storage.delete_upload, review_id)
    return review


def get_document_link(session: Session, review_id: UUID, settings: Settings) -> DocumentLink | None:
    """Return a temporary link to the original file, or None if the review does not exist."""
    if not DocumentReviewRepository(session).exists(review_id):
        return None
    return DocumentStorage(settings).create_document_link(review_id)


def decide(session: Session, review_id: UUID, request: DecisionRequest) -> DocumentReview | None:
    """Approve or reject a document. Return None if it does not exist."""
    repository = DocumentReviewRepository(session)
    is_approval = request.decision is ReviewActionType.APPROVED
    if is_approval:
        # Without this lock, two duplicates could be approved at the same time.
        repository.lock_for_adding()

    def build(review: DocumentReview) -> ReviewAction:
        approved = [
            (other.file_name, other.normalized)
            for other in (repository.list_newest_first() if is_approval else [])
            if other.id != review_id and other.status is ReviewStatus.APPROVED
        ]
        return rules.decide(review, request, check_duplicate(review.normalized, approved))

    return _act(session, review_id, build)


def reopen(session: Session, review_id: UUID) -> DocumentReview | None:
    return _act(session, review_id, rules.reopen)


def change_gl_account(
    session: Session, review_id: UUID, request: GLAccountRequest
) -> DocumentReview | None:
    return _act(session, review_id, lambda review: rules.change_account(review, request))


def get_correction_draft(session: Session, review_id: UUID) -> CorrectionDraft | None:
    review = DocumentReviewRepository(session).get(review_id)
    if review is None:
        return None
    rules.require_correctable(review)
    return draft_correction_email(review, NORTHSTAR_POLICY)


def record_correction_email(
    session: Session, review_id: UUID, email: CorrectionEmail
) -> DocumentReview | None:
    """Record an email that the reviewer sent. This does not send it."""
    return _act(session, review_id, lambda review: rules.request_correction(review, email))


def _act(
    session: Session, review_id: UUID, build: Callable[[DocumentReview], ReviewAction]
) -> DocumentReview | None:
    """Add an action to a review, one at a time. Return None if the review does not exist."""
    repository = DocumentReviewRepository(session)
    review = repository.get(review_id, for_update=True)
    if review is None:
        return None
    repository.add_action(review_id, build(review))
    updated = repository.get(review_id)
    session.commit()
    return updated


def delete_review(session: Session, review_id: UUID, settings: Settings) -> bool:
    """Delete a review and its file. Return False if the review does not exist."""
    if not DocumentReviewRepository(session).delete(review_id):
        return False
    DocumentStorage(settings).delete_document(review_id)
    session.commit()
    return True


def _clean_up(delete: Callable[[UUID], None], file_id: UUID) -> None:
    """Delete a leftover file without hiding the outcome of the request."""
    try:
        delete(file_id)
    except ProviderError:
        logger.exception("Could not delete leftover file %s", file_id)
