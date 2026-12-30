from dataclasses import dataclass
from datetime import timedelta
from decimal import Decimal
from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL, make_url

BACKEND_DIR = Path(__file__).resolve().parent.parent
COMPANY_NAME = "Northstar Facilities B.V."
MAX_UPLOAD_BYTES = 4 * 1024 * 1024
UPLOAD_URL_SECONDS = 5 * 60
DOCUMENT_URL_SECONDS = 5 * 60
ACCESS_TOKEN_LIFETIME = timedelta(days=7)


@dataclass(frozen=True)
class ReviewPolicy:
    customer_vat_id: str
    total_tolerance: Decimal
    minimum_confidence: float


NORTHSTAR_POLICY = ReviewPolicy(
    customer_vat_id="NL00449544B01",
    total_tolerance=Decimal("0.01"),
    minimum_confidence=0.80,
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    azure_document_intelligence_endpoint: str = Field(min_length=1)
    azure_document_intelligence_key: SecretStr = Field(min_length=1)

    openai_api_key: SecretStr = Field(min_length=1)
    model: str = Field(min_length=1)

    aws_region: str = Field(min_length=1)
    aws_access_key_id: str = Field(min_length=1)
    aws_secret_access_key: SecretStr = Field(min_length=1)
    aws_session_token: SecretStr | None = None
    s3_bucket: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$")

    jwt_secret: SecretStr = Field(min_length=32)

    database_url: SecretStr = Field(min_length=1)

    @property
    def sqlalchemy_url(self) -> URL:
        return make_url(self.database_url.get_secret_value()).set(drivername="postgresql+psycopg")


@lru_cache
def get_settings() -> Settings:
    return Settings.model_validate({})
