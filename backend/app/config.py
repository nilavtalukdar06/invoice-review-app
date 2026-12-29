from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    azure_document_intelligence_endpoint: str = Field(min_length=1)
    azure_document_intelligence_key: SecretStr = Field(min_length=1)

    openai_api_key: SecretStr = Field(min_length=1)
    model: str = Field(min_length=1)


@lru_cache
def get_settings() -> Settings:
    # Loaded from the environment; the checker still requires these arguments.
    return Settings()  # pyright: ignore[reportCallIssue]
