from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from app.config import NORTHSTAR_POLICY, Settings
from app.invoices.repository import DocumentReviewRepository
from app.invoices.storage import delete_upload, save_upload
from app.invoices.validation import validate_document
from app.pipelines.classification import classify_document
from app.providers.azure_document_intelligence import AzureDocumentExtractor, map_result
from app.providers.openai_gl_suggestion import suggest_gl_account
from app.schemas import DocumentReview, MediaType, ProcessedDocument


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


def create_review(
    session: Session, content: bytes, file_name: str, media_type: MediaType, settings: Settings
) -> DocumentReview:
    result = process_document(content, media_type, settings)
    review_id = uuid4()
    try:
        save_upload(review_id, media_type, content)
        review = DocumentReviewRepository(session).add(review_id, file_name, media_type, result)
        session.commit()
    except Exception:
        delete_upload(review_id, media_type)
        raise
    return review


def delete_review(session: Session, review_id: UUID) -> bool:
    """Delete a review and its file. Return False if the review does not exist."""
    media_type = DocumentReviewRepository(session).delete(review_id)
    if media_type is None:
        return False
    # Before the commit: if the file cannot be deleted, the row stays and the user can retry.
    delete_upload(review_id, media_type)
    session.commit()
    return True
