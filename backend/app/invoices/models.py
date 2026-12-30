from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import DateTime, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class DocumentReviewRow(Base):
    __tablename__ = "document_reviews"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    file_name: Mapped[str]
    media_type: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    result: Mapped[dict[str, Any]] = mapped_column(JSONB)  # A ProcessedDocument
