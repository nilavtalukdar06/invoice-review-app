from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.invoices.models import DocumentReviewRow
from app.schemas import DocumentReview, MediaType, ProcessedDocument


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

    def add(
        self, review_id: UUID, file_name: str, media_type: MediaType, result: ProcessedDocument
    ) -> DocumentReview:
        row = DocumentReviewRow(
            id=review_id,
            file_name=file_name,
            media_type=media_type.value,
            result=result.model_dump(mode="json"),
        )
        self._session.add(row)
        self._session.flush()
        return _to_review(row)

    def delete(self, review_id: UUID) -> MediaType | None:
        """Delete a review and return its media type, or None if it does not exist."""
        row = self._session.get(DocumentReviewRow, review_id, with_for_update=True)
        if row is None:
            return None
        self._session.delete(row)
        self._session.flush()
        return MediaType(row.media_type)


def _to_review(row: DocumentReviewRow) -> DocumentReview:
    return DocumentReview(
        id=row.id,
        file_name=row.file_name,
        media_type=MediaType(row.media_type),
        created_at=row.created_at,
        **row.result,
    )
