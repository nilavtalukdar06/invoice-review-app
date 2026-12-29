import datetime as dt
from datetime import date, time
from decimal import Decimal

from pydantic import Field

from app.schemas.common import Address, DocumentType, ExtractedDocument, Schema
from app.schemas.financial_document import LineItem, NormalizedDocument


class ReceiptLineItem(Schema):
    description: str | None = None
    product_code: str | None = None
    category: str | None = Field(None, description="Hotel receipts only")
    date: dt.date | None = Field(None, description="Hotel receipts only")
    quantity: Decimal | None = None
    quantity_unit: str | None = None
    unit_price: Decimal | None = None
    total_price: Decimal | None = None


class ReceiptPayment(Schema):
    method: str | None = None
    amount: Decimal | None = None


class Receipt(ExtractedDocument):
    merchant_name: str | None = None
    merchant_address: Address | None = None
    merchant_phone: str | None = None
    merchant_aliases: list[str] = Field(default_factory=list)
    country_region: str | None = Field(None, description="ISO 3166-1 alpha-3, such as NLD")

    expense_category: str | None = Field(None, description="Such as Meal or Fuel&Energy.Gas")
    transaction_date: date | None = None
    transaction_time: time | None = None

    tip: Decimal | None = None
    total: Decimal | None = None

    arrival_date: date | None = None
    departure_date: date | None = None
    balance: Decimal | None = None

    items: list[ReceiptLineItem] = Field(default_factory=list)
    payments: list[ReceiptPayment] = Field(default_factory=list)

    def to_normalized(self) -> NormalizedDocument:
        return NormalizedDocument(
            document_type=DocumentType.RECEIPT,
            vendor_name=self.merchant_name,
            vendor_address=self.merchant_address,
            invoice_date=self.transaction_date,
            currency=self.currency,
            subtotal=self.subtotal,
            total_tax=self.total_tax,
            invoice_total=self.total,
            line_items=[
                LineItem(
                    description=item.description,
                    product_code=item.product_code,
                    quantity=item.quantity,
                    unit=item.quantity_unit,
                    unit_price=item.unit_price,
                    amount=item.total_price,
                )
                for item in self.items
            ],
            confidence=self.confidence,
        )
