"""The rules of the review step. The state of a review follows from its events."""

from collections.abc import Iterable

from app.accounting.catalog import GL_CATALOG, GLAccount
from app.errors import ReviewInputError, ReviewStateError
from app.schemas import (
    CorrectionEmail,
    DecisionRequest,
    DocumentReview,
    DocumentType,
    GLAccountRequest,
    Issue,
    ReviewAction,
    ReviewActionType,
    ReviewEvent,
    ReviewStatus,
    Severity,
)

STATUS_AFTER = {
    ReviewActionType.APPROVED: ReviewStatus.APPROVED,
    ReviewActionType.REJECTED: ReviewStatus.REJECTED,
    ReviewActionType.REOPENED: ReviewStatus.PENDING,
    ReviewActionType.CORRECTION_REQUESTED: ReviewStatus.CORRECTION_REQUESTED,
}
OPEN_STATUSES = {ReviewStatus.PENDING, ReviewStatus.CORRECTION_REQUESTED}


def current_status(events: Iterable[ReviewEvent]) -> ReviewStatus:
    status = ReviewStatus.PENDING
    for event in events:
        status = STATUS_AFTER.get(event.type, status)
    return status


def current_account(suggested: GLAccount | None, events: Iterable[ReviewEvent]) -> GLAccount | None:
    account = suggested
    for event in events:
        if event.type is ReviewActionType.GL_ACCOUNT_CHANGED:
            account = event.gl_account
    return account


def decide(
    review: DocumentReview, request: DecisionRequest, approved_duplicates: list[Issue]
) -> ReviewAction:
    """Approve or reject. Approved duplicates are matches with documents approved earlier."""
    _require_open(review)
    if request.decision is ReviewActionType.REJECTED:
        if request.reason is None:
            raise ReviewInputError("Give a reason for the rejection.")
        return ReviewAction(type=request.decision, reason=request.reason)

    if review.gl_account is None:
        raise ReviewInputError("Choose a GL account before you approve the document.")
    if request.reason is None:
        if approved_duplicates:
            raise ReviewInputError(
                f"{approved_duplicates[0].message} That document is approved, "
                "so give a reason to approve this one too."
            )
        if any(issue.severity is Severity.ERROR for issue in review.issues):
            raise ReviewInputError("Give a reason for approving a document that has errors.")
    return ReviewAction(type=request.decision, reason=request.reason, gl_account=review.gl_account)


def reopen(review: DocumentReview) -> ReviewAction:
    if review.status in OPEN_STATUSES:
        raise ReviewStateError("The document is already open for review.")
    return ReviewAction(type=ReviewActionType.REOPENED)


def change_account(review: DocumentReview, request: GLAccountRequest) -> ReviewAction:
    _require_open(review)
    account = GL_CATALOG[request.account_code]
    if account == review.gl_account:
        raise ReviewInputError("The document already uses this GL account.")
    return ReviewAction(
        type=ReviewActionType.GL_ACCOUNT_CHANGED, reason=request.reason, gl_account=account
    )


def request_correction(review: DocumentReview, email: CorrectionEmail) -> ReviewAction:
    require_correctable(review)
    return ReviewAction(type=ReviewActionType.CORRECTION_REQUESTED, email=email)


def require_correctable(review: DocumentReview) -> None:
    _require_open(review)
    if review.normalized.document_type is not DocumentType.INVOICE:
        raise ReviewStateError("Corrections can be requested for invoices only.")


def _require_open(review: DocumentReview) -> None:
    if review.status not in OPEN_STATUSES:
        raise ReviewStateError(
            f"The document is already {review.status}. Reopen it to make changes."
        )
