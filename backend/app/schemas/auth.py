from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, SecretStr, StringConstraints

from app.schemas.common import EMAIL_PATTERN, Schema

Email = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_lower=True, max_length=254, pattern=EMAIL_PATTERN),
]


class RegisterRequest(Schema):
    email: Email
    password: SecretStr = Field(min_length=8, max_length=128)


class LoginRequest(Schema):
    email: Email
    password: SecretStr = Field(min_length=1, max_length=128)


class AccessToken(Schema):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class User(Schema):
    id: UUID
    email: str
