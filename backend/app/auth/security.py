from datetime import UTC, datetime
from functools import lru_cache
from uuid import UUID

import jwt
from pwdlib import PasswordHash

from app.config import ACCESS_TOKEN_LIFETIME, Settings
from app.errors import InvalidTokenError

ALGORITHM = "HS256"

_password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    matches = _password_hash.verify(password, password_hash or _placeholder_hash())
    return matches and password_hash is not None


@lru_cache
def _placeholder_hash() -> str:
    return hash_password("placeholder")


def create_access_token(user_id: UUID, settings: Settings) -> str:
    issued_at = datetime.now(UTC)
    return jwt.encode(
        {"sub": str(user_id), "iat": issued_at, "exp": issued_at + ACCESS_TOKEN_LIFETIME},
        settings.jwt_secret.get_secret_value(),
        algorithm=ALGORITHM,
    )


def read_access_token(token: str, settings: Settings) -> UUID:
    try:
        claims = jwt.decode(
            token,
            settings.jwt_secret.get_secret_value(),
            algorithms=[ALGORITHM],
            options={"require": ["sub", "iat", "exp"]},
        )
        return UUID(claims["sub"])
    except (jwt.InvalidTokenError, ValueError) as error:
        raise InvalidTokenError("The access token is invalid or expired") from error
