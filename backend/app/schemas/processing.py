from datetime import datetime
from enum import StrEnum
from uuid import UUID

from app.accounting.catalog import GLAccount
from app.schemas.common import MediaType, Schema
from app.schemas.financial_document import NormalizedDocument
from app.schemas.invoice import Invoice
from app.schemas.receipt import Receipt
from app.schemas.review import ReviewEvent, ReviewStatus


class Severity(StrEnum):
    ERROR = "error"
    WARNING = "warning"


class IssueCode(StrEnum):
    VENDOR_NAME_REQUIRED = "vendor_name_required"
    VENDOR_VAT_ID_REQUIRED = "vendor_vat_id_required"
    VENDOR_VAT_ID_INVALID = "vendor_vat_id_invalid"
    CUSTOMER_NAME_REQUIRED = "customer_name_required"
    CUSTOMER_VAT_ID_REQUIRED = "customer_vat_id_required"
    CUSTOMER_VAT_ID_INVALID = "customer_vat_id_invalid"
    CUSTOMER_VAT_ID_MISMATCH = "customer_vat_id_mismatch"
    INVOICE_NUMBER_REQUIRED = "invoice_number_required"
    INVOICE_DATE_REQUIRED = "invoice_date_required"
    DATE_ORDER_INVALID = "date_order_invalid"
    PURCHASE_ORDER_MISSING = "purchase_order_missing"
    CURRENCY_REQUIRED = "currency_required"
    TOTAL_TAX_REQUIRED = "total_tax_required"
    INVOICE_TOTAL_REQUIRED = "invoice_total_required"
    INVOICE_TOTAL_NOT_POSITIVE = "invoice_total_not_positive"
    INVOICE_TOTAL_MISMATCH = "invoice_total_mismatch"
    DUPLICATE_INVOICE = "duplicate_invoice"
    TOTALS_NOT_CHECKED = "totals_not_checked"
    LOW_CONFIDENCE = "low_confidence"


class Issue(Schema):
    code: IssueCode
    severity: Severity
    field: str
    message: str


class GLSuggestion(Schema):
    """A proposal for the reviewer, who makes the final choice."""

    account: GLAccount | None
    reason: str


class ProcessedDocument(Schema):
    extracted: Invoice | Receipt
    normalized: NormalizedDocument
    issues: list[Issue]
    gl_suggestion: GLSuggestion


class DocumentReview(ProcessedDocument):
    """A processed document as stored, with its review."""

    id: UUID
    file_name: str
    media_type: MediaType
    created_at: datetime
    status: ReviewStatus
    gl_account: GLAccount | None
    """The reviewer's choice, or the suggestion if the reviewer made none."""
    history: list[ReviewEvent]
    """Review actions, oldest first."""
