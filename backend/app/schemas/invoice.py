import datetime as dt
from datetime import date
from decimal import Decimal

from pydantic import Field

from app.schemas.common import Address, DocumentType, ExtractedDocument, Schema
from app.schemas.financial_document import LineItem, NormalizedDocument


class InvoiceLineItem(Schema):
    description: str | None = None
    product_code: str | None = None
    date: dt.date | None = Field(None, description="Delivery or service date")
    quantity: Decimal | None = None
    unit: str | None = None
    unit_price: Decimal | None = None
    tax: Decimal | None = None
    tax_rate: str | None = None
    amount: Decimal | None = None


class PaymentDetail(Schema):
    iban: str | None = None
    swift: str | None = None
    bank_account_number: str | None = None


class Invoice(ExtractedDocument):
    vendor_name: str | None = None
    vendor_vat_id: str | None = None
    vendor_address: Address | None = None
    vendor_address_recipient: str | None = None
    kvk_number: str | None = Field(None, description="Dutch Chamber of Commerce number")
    customer_name: str | None = None
    customer_id: str | None = None
    customer_vat_id: str | None = None
    customer_address: Address | None = None
    customer_address_recipient: str | None = None
    billing_address: Address | None = None
    billing_address_recipient: str | None = None
    shipping_address: Address | None = None
    shipping_address_recipient: str | None = None
    service_address: Address | None = None
    service_address_recipient: str | None = None
    remittance_address: Address | None = None
    remittance_address_recipient: str | None = None

    invoice_number: str | None = None
    invoice_date: date | None = None
    due_date: date | None = None
    purchase_order: str | None = None
    payment_term: str | None = None
    service_start_date: date | None = None
    service_end_date: date | None = None

    total_discount: Decimal | None = None
    invoice_total: Decimal | None = None
    amount_due: Decimal | None = None
    previous_unpaid_balance: Decimal | None = None

    items: list[InvoiceLineItem] = Field(default_factory=list)
    payment_details: list[PaymentDetail] = Field(default_factory=list)

    def to_normalized(self) -> NormalizedDocument:
        shared = set(NormalizedDocument.model_fields) - {"document_type", "line_items"}
        return NormalizedDocument(
            document_type=DocumentType.INVOICE,
            line_items=[
                LineItem(**item.model_dump(include=set(LineItem.model_fields)))
                for item in self.items
            ],
            **self.model_dump(include=shared),
        )
