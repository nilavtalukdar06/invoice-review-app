from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.models import UserRow
from app.auth.security import create_access_token, hash_password, verify_password
from app.config import Settings
from app.errors import EmailTakenError, InvalidCredentialsError
from app.schemas import AccessToken, LoginRequest, RegisterRequest


def register(session: Session, request: RegisterRequest, settings: Settings) -> AccessToken:
    user = UserRow(
        email=request.email,
        password_hash=hash_password(request.password.get_secret_value()),
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError as error:
        raise EmailTakenError("An account with this email already exists.") from error
    return AccessToken(access_token=create_access_token(user.id, settings))


def log_in(session: Session, request: LoginRequest, settings: Settings) -> AccessToken:
    user = session.scalar(select(UserRow).where(UserRow.email == request.email))
    password_hash = user.password_hash if user else None
    if not verify_password(request.password.get_secret_value(), password_hash) or user is None:
        raise InvalidCredentialsError("Incorrect email or password.")
    return AccessToken(access_token=create_access_token(user.id, settings))
