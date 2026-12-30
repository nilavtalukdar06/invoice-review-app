from dataclasses import dataclass
from decimal import Decimal
from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

BACKEND_DIR = Path(__file__).resolve().parent.parent
MAX_UPLOAD_BYTES = 4 * 1024 * 1024
UPLOAD_URL_SECONDS = 5 * 60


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
    aws_session_token: SecretStr | None = None  # Only for temporary credentials
    # No dots: they are valid in bucket names but break HTTPS to the bucket's host name.
    s3_bucket: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$")

    postgres_user: str = "invoice"
    postgres_password: SecretStr = Field(min_length=1)
    postgres_db: str = "invoice_review"
    postgres_port: int = 5432

    @property
    def database_url(self) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host="127.0.0.1",
            port=self.postgres_port,
            database=self.postgres_db,
        )


@lru_cache
def get_settings() -> Settings:
    # Loaded from the environment; the checker still requires these arguments.
    return Settings()  # pyright: ignore[reportCallIssue]
