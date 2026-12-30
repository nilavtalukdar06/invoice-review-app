from app.config import COMPANY_NAME, ReviewPolicy
from app.schemas import CorrectionDraft, DocumentReview, Issue, IssueCode

# Issues that are missing here are about our own processing, so the supplier cannot fix them.
REQUESTS = {
    IssueCode.VENDOR_NAME_REQUIRED: "Add your company name.",
    IssueCode.VENDOR_VAT_ID_REQUIRED: "Add your VAT ID.",
    IssueCode.VENDOR_VAT_ID_INVALID: "Correct your VAT ID. {message}",
    IssueCode.CUSTOMER_NAME_REQUIRED: "Add our company name, {company}.",
    IssueCode.CUSTOMER_VAT_ID_REQUIRED: "Add our VAT ID, {customer_vat_id}.",
    IssueCode.CUSTOMER_VAT_ID_INVALID: "Correct our VAT ID. It is {customer_vat_id}.",
    IssueCode.CUSTOMER_VAT_ID_MISMATCH: "Correct our VAT ID. It is {customer_vat_id}.",
    IssueCode.INVOICE_NUMBER_REQUIRED: "Add an invoice number.",
    IssueCode.INVOICE_DATE_REQUIRED: "Add the invoice date.",
    IssueCode.DATE_ORDER_INVALID: "Correct the dates. {message}",
    IssueCode.PURCHASE_ORDER_MISSING: "Add our purchase order number.",
    IssueCode.CURRENCY_REQUIRED: "Add the currency.",
    IssueCode.TOTAL_TAX_REQUIRED: "Add the VAT total.",
    IssueCode.INVOICE_TOTAL_REQUIRED: "Add the invoice total.",
    IssueCode.INVOICE_TOTAL_NOT_POSITIVE: "Correct the total. {message}",
    IssueCode.INVOICE_TOTAL_MISMATCH: "Correct the amounts. {message}",
    IssueCode.DUPLICATE_INVOICE: (
        "Use a new invoice number, or tell us if this is a copy. "
        "We already received an invoice with this number."
    ),
}


def draft_correction_email(review: DocumentReview, policy: ReviewPolicy) -> CorrectionDraft:
    document = review.normalized
    number = f"invoice {document.invoice_number}" if document.invoice_number else "your invoice"
    date = document.invoice_date
    dated = f" dated {date.day} {date:%B %Y}" if date else ""
    requests = [
        f"- {_describe(issue, policy)}" for issue in review.issues if issue.code in REQUESTS
    ]
    if requests:
        request = "\n".join(
            ["We cannot process it yet. Please send us a corrected invoice:", "", *requests]
        )
    else:
        request = "We cannot process it yet. Please check it and send us a corrected invoice."

    greeting = f"Hello {document.vendor_name}," if document.vendor_name else "Hello,"
    return CorrectionDraft(
        subject=f"Correction needed for {number}",
        body="\n\n".join(
            [
                greeting,
                f"Thank you for {number}{dated}.",
                request,
                f"Kind regards,\n{COMPANY_NAME}",
            ]
        ),
    )


def _describe(issue: Issue, policy: ReviewPolicy) -> str:
    return REQUESTS[issue.code].format(
        message=issue.message, company=COMPANY_NAME, customer_vat_id=policy.customer_vat_id
    )
