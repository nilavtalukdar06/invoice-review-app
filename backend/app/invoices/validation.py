from collections.abc import Iterable

from stdnum.eu import vat
from stdnum.exceptions import ValidationError

from app.config import ReviewPolicy
from app.schemas import DocumentType, Issue, IssueCode, NormalizedDocument, Severity

RECEIPT_REQUIRED = {
    "vendor_name": (IssueCode.VENDOR_NAME_REQUIRED, "Merchant name"),
    "invoice_date": (IssueCode.INVOICE_DATE_REQUIRED, "Transaction date"),
    "currency": (IssueCode.CURRENCY_REQUIRED, "Currency"),
    "total_tax": (IssueCode.TOTAL_TAX_REQUIRED, "VAT total"),
    "invoice_total": (IssueCode.INVOICE_TOTAL_REQUIRED, "Total"),
}

INVOICE_REQUIRED = {
    "vendor_name": (IssueCode.VENDOR_NAME_REQUIRED, "Supplier name"),
    "vendor_vat_id": (IssueCode.VENDOR_VAT_ID_REQUIRED, "Supplier VAT ID"),
    "customer_name": (IssueCode.CUSTOMER_NAME_REQUIRED, "Customer name"),
    "customer_vat_id": (IssueCode.CUSTOMER_VAT_ID_REQUIRED, "Customer VAT ID"),
    "invoice_number": (IssueCode.INVOICE_NUMBER_REQUIRED, "Invoice number"),
    "invoice_date": (IssueCode.INVOICE_DATE_REQUIRED, "Invoice date"),
    "currency": (IssueCode.CURRENCY_REQUIRED, "Currency"),
    "invoice_total": (IssueCode.INVOICE_TOTAL_REQUIRED, "Total"),
}


def validate_document(document: NormalizedDocument, policy: ReviewPolicy) -> list[Issue]:
    if document.document_type is DocumentType.INVOICE:
        return [
            *_check_required(document, INVOICE_REQUIRED),
            *_check_vat_ids(document, policy),
            *_check_date_order(document),
            *_check_purchase_order(document),
            *_check_totals(document, policy),
            *_check_confidence(document, policy),
        ]
    return [
        *_check_required(document, RECEIPT_REQUIRED),
        *_check_totals(document, policy),
        *_check_confidence(document, policy),
    ]


def check_duplicate(
    document: NormalizedDocument, earlier: Iterable[tuple[str, NormalizedDocument]]
) -> list[Issue]:
    """Report an invoice that matches an earlier one. Earlier documents come with a file name."""
    for file_name, other in earlier:
        if _is_same_invoice(document, other):
            return [
                _error(
                    IssueCode.DUPLICATE_INVOICE,
                    "invoice_number",
                    f"Invoice {document.invoice_number} from this supplier was already "
                    f"uploaded as {file_name}.",
                )
            ]
    return []


def canonical_vat_id(vat_id: str) -> str | None:
    """Return the standard form of an EU VAT ID, or None if its format or check digits are wrong.

    This is an offline check. It does not show that the number is registered.
    """
    try:
        return vat.validate(vat_id)
    except ValidationError:
        return None


def _is_same_invoice(document: NormalizedDocument, other: NormalizedDocument) -> bool:
    if not document.document_type is other.document_type is DocumentType.INVOICE:
        return False
    number = _comparable(document.invoice_number)
    if not number or number != _comparable(other.invoice_number):
        return False

    vat_id = canonical_vat_id(document.vendor_vat_id or "")
    other_vat_id = canonical_vat_id(other.vendor_vat_id or "")
    if vat_id and other_vat_id:
        return vat_id == other_vat_id
    # Without two valid VAT IDs, the name is the only way to recognize the supplier.
    name = _comparable(document.vendor_name)
    return bool(name) and name == _comparable(other.vendor_name)


def _comparable(text: str | None) -> str:
    """Ignore case and spacing, which can differ between two scans of one document."""
    return "".join((text or "").split()).casefold()


def _error(code: IssueCode, field: str, message: str) -> Issue:
    return Issue(code=code, severity=Severity.ERROR, field=field, message=message)


def _warning(code: IssueCode, field: str, message: str) -> Issue:
    return Issue(code=code, severity=Severity.WARNING, field=field, message=message)


def _check_required(
    document: NormalizedDocument, required: dict[str, tuple[IssueCode, str]]
) -> list[Issue]:
    return [
        _error(code, field, f"{label} is missing.")
        for field, (code, label) in required.items()
        if getattr(document, field) in (None, "")
    ]


def _check_vat_ids(document: NormalizedDocument, policy: ReviewPolicy) -> list[Issue]:
    issues = []
    vendor, customer = document.vendor_vat_id, document.customer_vat_id
    if vendor and canonical_vat_id(vendor) is None:
        issues.append(
            _error(
                IssueCode.VENDOR_VAT_ID_INVALID,
                "vendor_vat_id",
                f"Supplier VAT ID {vendor} does not have a valid EU VAT format.",
            )
        )
    if customer:
        canonical = canonical_vat_id(customer)
        if canonical is None:
            issues.append(
                _error(
                    IssueCode.CUSTOMER_VAT_ID_INVALID,
                    "customer_vat_id",
                    f"Customer VAT ID {customer} does not have a valid EU VAT format.",
                )
            )
        elif canonical != canonical_vat_id(policy.customer_vat_id):
            issues.append(
                _error(
                    IssueCode.CUSTOMER_VAT_ID_MISMATCH,
                    "customer_vat_id",
                    f"Customer VAT ID {customer} is not {policy.customer_vat_id}.",
                )
            )
    return issues


def _check_date_order(document: NormalizedDocument) -> list[Issue]:
    issued, due = document.invoice_date, document.due_date
    if issued and due and due < issued:
        return [
            _error(
                IssueCode.DATE_ORDER_INVALID,
                "due_date",
                f"Due date {due} is before invoice date {issued}.",
            )
        ]
    return []


def _check_purchase_order(document: NormalizedDocument) -> list[Issue]:
    if document.purchase_order:
        return []
    return [
        _warning(IssueCode.PURCHASE_ORDER_MISSING, "purchase_order", "Purchase order is missing.")
    ]


def _check_totals(document: NormalizedDocument, policy: ReviewPolicy) -> list[Issue]:
    subtotal, tax, total = document.subtotal, document.total_tax, document.invoice_total
    if total is None:
        return []  # Already reported as a required field

    issues = []
    if total <= 0:
        issues.append(
            _error(
                IssueCode.INVOICE_TOTAL_NOT_POSITIVE,
                "invoice_total",
                f"Total {total} is not greater than zero.",
            )
        )

    if subtotal is None:
        issues.append(_totals_not_checked("subtotal", "the subtotal is missing"))
    elif tax is None:
        # A receipt already has an error for its missing VAT total.
        if document.document_type is DocumentType.INVOICE:
            issues.append(_totals_not_checked("total_tax", "the VAT total is missing"))
    elif abs(subtotal + tax - total) > policy.total_tolerance:
        issues.append(
            _error(
                IssueCode.INVOICE_TOTAL_MISMATCH,
                "invoice_total",
                f"Subtotal {subtotal} plus VAT {tax} is {subtotal + tax}, "
                f"but the total is {total}.",
            )
        )
    return issues


def _totals_not_checked(field: str, reason: str) -> Issue:
    return _warning(
        IssueCode.TOTALS_NOT_CHECKED, field, f"The total could not be checked because {reason}."
    )


def _check_confidence(document: NormalizedDocument, policy: ReviewPolicy) -> list[Issue]:
    if document.confidence is None or document.confidence >= policy.minimum_confidence:
        return []
    return [
        _warning(
            IssueCode.LOW_CONFIDENCE,
            "confidence",
            f"Extraction confidence {document.confidence:.3f} is below "
            f"{policy.minimum_confidence:.2f}.",
        )
    ]
