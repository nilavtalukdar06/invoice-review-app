from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.auth.models import UserRow
from app.auth.security import read_access_token
from app.config import Settings, get_settings
from app.database import get_session
from app.errors import InvalidTokenError

bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    session: Annotated[Session, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> UserRow:
    if credentials is None:
        raise _unauthorized("Sign in to continue.")
    try:
        user_id = read_access_token(credentials.credentials, settings)
    except InvalidTokenError as error:
        raise _unauthorized("Your session has expired. Sign in again.") from error
    user = session.get(UserRow, user_id)
    if user is None:
        raise _unauthorized("Your session has expired. Sign in again.")
    return user


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"}
    )


CurrentUser = Annotated[UserRow, Depends(get_current_user)]
