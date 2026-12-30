from decimal import Decimal
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class DocumentType(StrEnum):
    INVOICE = "invoice"
    RECEIPT = "receipt"


class MediaType(StrEnum):
    PDF = "application/pdf"
    PNG = "image/png"
    JPEG = "image/jpeg"


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Address(Schema):
    full_text: str | None = Field(None, description="Address exactly as printed")
    street: str | None = None
    city: str | None = None
    postal_code: str | None = None
    state: str | None = None
    country_region: str | None = None


class TaxDetail(Schema):
    amount: Decimal | None = None
    rate_percent: Decimal | None = Field(None, description="21 means 21%")
    net_amount: Decimal | None = None
    description: str | None = None


class ExtractedDocument(Schema):
    currency: str | None = Field(None, description="ISO 4217 code, such as EUR")
    subtotal: Decimal | None = None
    total_tax: Decimal | None = None
    tax_details: list[TaxDetail] = Field(default_factory=list)

    confidence: float | None = Field(
        None, ge=0, le=1, description="How sure the extractor is of the document type"
    )
    field_confidence: dict[str, float] = Field(
        default_factory=dict, description="Extractor confidence per field name of this model"
    )
