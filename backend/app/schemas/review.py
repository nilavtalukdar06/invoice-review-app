from datetime import datetime
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import BeforeValidator, Field, StringConstraints

from app.accounting.catalog import GLAccount, GLAccountCode
from app.schemas.common import Schema


class ReviewStatus(StrEnum):
    PENDING = "pending"
    CORRECTION_REQUESTED = "correction_requested"
    APPROVED = "approved"
    REJECTED = "rejected"


class ReviewActionType(StrEnum):
    APPROVED = "approved"
    REJECTED = "rejected"
    REOPENED = "reopened"
    GL_ACCOUNT_CHANGED = "gl_account_changed"
    CORRECTION_REQUESTED = "correction_requested"


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


Reason = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None,
    BeforeValidator(_blank_to_none),
]


class CorrectionDraft(Schema):
    subject: str
    body: str


class CorrectionEmail(Schema):
    """An email to the supplier, as the reviewer sent it."""

    to: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    subject: str = Field(min_length=1, max_length=200, pattern=r"^[^\r\n]+$")
    body: str = Field(min_length=1, max_length=10_000)


class ReviewAction(Schema):
    type: ReviewActionType
    reason: str | None = None
    gl_account: GLAccount | None = None
    email: CorrectionEmail | None = None


class ReviewEvent(ReviewAction):
    """An action as stored."""

    created_at: datetime


class DecisionRequest(Schema):
    decision: Literal[ReviewActionType.APPROVED, ReviewActionType.REJECTED]
    reason: Reason = None


class GLAccountRequest(Schema):
    account_code: GLAccountCode
    reason: Reason = None
