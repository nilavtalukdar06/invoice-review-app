from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import ReviewExistsError
from app.invoices.models import DocumentReviewRow
from app.schemas import DocumentReview, MediaType, ProcessedDocument

# An arbitrary number that identifies this lock within the database.
ADD_REVIEW_LOCK = 7_301_001


class DocumentReviewRepository:
    """Reads and writes reviews. The caller commits."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_newest_first(self) -> list[DocumentReview]:
        rows = self._session.scalars(
            select(DocumentReviewRow).order_by(
                DocumentReviewRow.created_at.desc(), DocumentReviewRow.id
            )
        )
        return [_to_review(row) for row in rows]

    def lock_for_adding(self) -> None:
        """Let one transaction at a time compare a document with the stored ones and add it."""
        self._session.execute(select(func.pg_advisory_xact_lock(ADD_REVIEW_LOCK)))

    def exists(self, review_id: UUID) -> bool:
        return self._session.get(DocumentReviewRow, review_id) is not None

    def add(
        self, review_id: UUID, file_name: str, media_type: MediaType, result: ProcessedDocument
    ) -> DocumentReview:
        """Add a review. Raise ReviewExistsError if the ID is taken."""
        row = DocumentReviewRow(
            id=review_id,
            file_name=file_name,
            media_type=media_type.value,
            result=result.model_dump(mode="json"),
        )
        self._session.add(row)
        try:
            self._session.flush()
        except IntegrityError as error:
            raise ReviewExistsError("This upload already has a review") from error
        return _to_review(row)

    def delete(self, review_id: UUID) -> bool:
        """Delete a review. Return False if it does not exist."""
        row = self._session.get(DocumentReviewRow, review_id, with_for_update=True)
        if row is None:
            return False
        self._session.delete(row)
        self._session.flush()
        return True


def _to_review(row: DocumentReviewRow) -> DocumentReview:
    return DocumentReview(
        id=row.id,
        file_name=row.file_name,
        media_type=MediaType(row.media_type),
        created_at=row.created_at,
        **row.result,
    )
