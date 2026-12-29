from datetime import date
from decimal import Decimal

from pydantic import Field

from app.schemas.common import Address, DocumentType, Schema


class LineItem(Schema):
    description: str | None = None
    product_code: str | None = None
    quantity: Decimal | None = None
    unit: str | None = None
    unit_price: Decimal | None = None
    tax_rate: str | None = None
    amount: Decimal | None = None


class NormalizedDocument(Schema):
    document_type: DocumentType
    vendor_name: str | None = None
    vendor_vat_id: str | None = None
    vendor_address: Address | None = None
    customer_name: str | None = None
    customer_vat_id: str | None = None
    customer_address: Address | None = None
    invoice_number: str | None = None
    invoice_date: date | None = None
    due_date: date | None = None
    purchase_order: str | None = None
    currency: str | None = None
    subtotal: Decimal | None = None
    total_tax: Decimal | None = None
    invoice_total: Decimal | None = None
    line_items: list[LineItem] = Field(default_factory=list)
    confidence: float | None = Field(
        None, ge=0, le=1, description="How sure the extractor is of the document type"
    )
