import io
import re
from collections.abc import Callable, Mapping
from decimal import Decimal
from typing import Any

from azure.ai.documentintelligence import DocumentIntelligenceClient
from azure.ai.documentintelligence.models import AnalyzeResult, DocumentField
from azure.core.credentials import AzureKeyCredential
from azure.core.exceptions import AzureError

from app.config import Settings
from app.errors import DocumentRejectedError, ProviderError
from app.schemas import (
    Address,
    DocumentType,
    Invoice,
    InvoiceLineItem,
    PaymentDetail,
    Receipt,
    ReceiptLineItem,
    ReceiptPayment,
    TaxDetail,
)

Fields = Mapping[str, DocumentField]
Converter = Callable[[DocumentField], Any]
FieldMap = Mapping[str, tuple[str, Converter]]

NUMBER = r"\d+(?:[.,]\d+)?"

class AzureDocumentExtractor:
    def __init__(self, settings: Settings) -> None:
        self._client = DocumentIntelligenceClient(
            endpoint=settings.azure_document_intelligence_endpoint,
            credential=AzureKeyCredential(
                settings.azure_document_intelligence_key.get_secret_value()
            ),
        )

    def analyze(self, content: bytes, document_type: DocumentType) -> dict[str, Any]:
        try:
            poller = self._client.begin_analyze_document(
                f"prebuilt-{document_type}", io.BytesIO(content)
            )
            return poller.result().as_dict()
        except AzureError as error:
            raise ProviderError("Azure Document Intelligence could not read the file") from error


def map_result(raw: Mapping[str, Any], document_type: DocumentType) -> Invoice | Receipt:
    documents = AnalyzeResult(dict(raw)).documents
    if not documents:
        raise DocumentRejectedError(f"Azure found no {document_type} in this file")
    if len(documents) > 1:
        raise DocumentRejectedError(
            f"Azure found {len(documents)} {document_type} documents in this file; "
            "upload one document per file"
        )
    document = documents[0]
    fields = document.fields or {}

    if document_type is DocumentType.INVOICE:
        model, field_map, total_names = Invoice, INVOICE_FIELDS, ("InvoiceTotal", "AmountDue")
    else:
        model, field_map, total_names = Receipt, RECEIPT_FIELDS, ("Total",)

    values = _convert(fields, field_map)
    confidence = {
        attribute: score
        for attribute, (name, _) in field_map.items()
        if attribute in values and (score := fields[name].confidence) is not None
    }
    return model(
        **values,
        currency=_currency_code(fields, (*total_names, "SubTotal", "Subtotal", "TotalTax")),
        confidence=document.confidence,
        field_confidence=confidence,
    )


def _convert(fields: Fields, field_map: FieldMap) -> dict[str, Any]:
    values = {}
    for attribute, (name, converter) in field_map.items():
        if name in fields and (value := converter(fields[name])) is not None:
            values[attribute] = value
    return values


def _text(field: DocumentField) -> str | None:
    return field.value_string or field.content


def _tax_id(field: DocumentField) -> str | None:
    text = _text(field)
    return "".join(text.split()) if text else None


def _date(field: DocumentField):
    return field.value_date


def _time(field: DocumentField):
    return field.value_time


def _phone(field: DocumentField) -> str | None:
    return field.value_phone_number or field.content


def _country(field: DocumentField) -> str | None:
    return field.value_country_region


def _plain(number: Decimal) -> Decimal:
    """Drop trailing zeros without turning 20 into 2E+1."""
    whole = number.to_integral_value()
    return whole if number == whole else number.normalize()


def _number(field: DocumentField) -> Decimal | None:
    return None if field.value_number is None else _plain(Decimal(str(field.value_number)))


def _money(field: DocumentField) -> Decimal | None:
    if field.value_currency is None or field.value_currency.amount is None:
        return None
    amount = Decimal(str(field.value_currency.amount))
    cents = amount.quantize(Decimal("0.01"))
    return cents if cents == amount else amount


def _rate_percent(field: DocumentField) -> Decimal | None:
    if field.value_number is not None:
        return _plain(Decimal(str(field.value_number)) * 100)
    text = (_text(field) or "").strip()
    if match := re.search(rf"({NUMBER})\s*%", text):
        return _plain(Decimal(match[1].replace(",", ".")))
    # Without a percent sign, only a bare number is safe to read: "VAT 2" may be a tax code.
    # Below 1 it is a fraction, like Azure's numeric rates.
    if re.fullmatch(NUMBER, text):
        rate = Decimal(text.replace(",", "."))
        return _plain(rate * 100 if rate < 1 else rate)
    return None


def _currency_code(fields: Fields, names: tuple[str, ...]) -> str | None:
    for name in names:
        value = fields[name].value_currency if name in fields else None
        if value and value.currency_code:
            return value.currency_code
    return None


def _address(field: DocumentField) -> Address:
    parsed = field.value_address
    return Address(
        full_text=field.content,
        street=parsed.street_address if parsed else None,
        city=parsed.city if parsed else None,
        postal_code=parsed.postal_code if parsed else None,
        state=parsed.state if parsed else None,
        country_region=parsed.country_region if parsed else None,
    )


def _list_of(model: type, field_map: FieldMap) -> Converter:
    def convert(field: DocumentField) -> list:
        return [
            model(**_convert(entry.value_object or {}, field_map))
            for entry in field.value_array or []
        ]

    return convert


def _strings(field: DocumentField) -> list[str]:
    return [text for entry in field.value_array or [] if (text := _text(entry))]


TAX_DETAIL_FIELDS: FieldMap = {
    "amount": ("Amount", _money),
    "rate_percent": ("Rate", _rate_percent),
    "net_amount": ("NetAmount", _money),
    "description": ("Description", _text),
}

INVOICE_ITEM_FIELDS: FieldMap = {
    "description": ("Description", _text),
    "product_code": ("ProductCode", _text),
    "date": ("Date", _date),
    "quantity": ("Quantity", _number),
    "unit": ("Unit", _text),
    "unit_price": ("UnitPrice", _money),
    "tax": ("Tax", _money),
    "tax_rate": ("TaxRate", _text),
    "amount": ("Amount", _money),
}

PAYMENT_DETAIL_FIELDS: FieldMap = {
    "iban": ("IBAN", _text),
    "swift": ("SWIFT", _text),
    "bank_account_number": ("BankAccountNumber", _text),
}

INVOICE_FIELDS: FieldMap = {
    "vendor_name": ("VendorName", _text),
    "vendor_vat_id": ("VendorTaxId", _tax_id),
    "vendor_address": ("VendorAddress", _address),
    "vendor_address_recipient": ("VendorAddressRecipient", _text),
    "kvk_number": ("KVKNumber", _text),
    "customer_name": ("CustomerName", _text),
    "customer_id": ("CustomerId", _text),
    "customer_vat_id": ("CustomerTaxId", _tax_id),
    "customer_address": ("CustomerAddress", _address),
    "customer_address_recipient": ("CustomerAddressRecipient", _text),
    "billing_address": ("BillingAddress", _address),
    "billing_address_recipient": ("BillingAddressRecipient", _text),
    "shipping_address": ("ShippingAddress", _address),
    "shipping_address_recipient": ("ShippingAddressRecipient", _text),
    "service_address": ("ServiceAddress", _address),
    "service_address_recipient": ("ServiceAddressRecipient", _text),
    "remittance_address": ("RemittanceAddress", _address),
    "remittance_address_recipient": ("RemittanceAddressRecipient", _text),
    "invoice_number": ("InvoiceId", _text),
    "invoice_date": ("InvoiceDate", _date),
    "due_date": ("DueDate", _date),
    "purchase_order": ("PurchaseOrder", _text),
    "payment_term": ("PaymentTerm", _text),
    "service_start_date": ("ServiceStartDate", _date),
    "service_end_date": ("ServiceEndDate", _date),
    "subtotal": ("SubTotal", _money),
    "total_discount": ("TotalDiscount", _money),
    "total_tax": ("TotalTax", _money),
    "invoice_total": ("InvoiceTotal", _money),
    "amount_due": ("AmountDue", _money),
    "previous_unpaid_balance": ("PreviousUnpaidBalance", _money),
    "tax_details": ("TaxDetails", _list_of(TaxDetail, TAX_DETAIL_FIELDS)),
    "items": ("Items", _list_of(InvoiceLineItem, INVOICE_ITEM_FIELDS)),
    "payment_details": ("PaymentDetails", _list_of(PaymentDetail, PAYMENT_DETAIL_FIELDS)),
}

RECEIPT_ITEM_FIELDS: FieldMap = {
    "description": ("Description", _text),
    "product_code": ("ProductCode", _text),
    "category": ("Category", _text),
    "date": ("Date", _date),
    "quantity": ("Quantity", _number),
    "quantity_unit": ("QuantityUnit", _text),
    "unit_price": ("Price", _money),
    "total_price": ("TotalPrice", _money),
}

PAYMENT_FIELDS: FieldMap = {
    "method": ("Method", _text),
    "amount": ("Amount", _money),
}

RECEIPT_FIELDS: FieldMap = {
    "merchant_name": ("MerchantName", _text),
    "merchant_address": ("MerchantAddress", _address),
    "merchant_phone": ("MerchantPhoneNumber", _phone),
    "merchant_aliases": ("MerchantAliases", _strings),
    "country_region": ("CountryRegion", _country),
    "expense_category": ("ReceiptType", _text),
    "transaction_date": ("TransactionDate", _date),
    "transaction_time": ("TransactionTime", _time),
    "subtotal": ("Subtotal", _money),
    "total_tax": ("TotalTax", _money),
    "tip": ("Tip", _money),
    "total": ("Total", _money),
    "arrival_date": ("ArrivalDate", _date),
    "departure_date": ("DepartureDate", _date),
    "balance": ("Balance", _money),
    "tax_details": ("TaxDetails", _list_of(TaxDetail, TAX_DETAIL_FIELDS)),
    "items": ("Items", _list_of(ReceiptLineItem, RECEIPT_ITEM_FIELDS)),
    "payments": ("Payments", _list_of(ReceiptPayment, PAYMENT_FIELDS)),
}
