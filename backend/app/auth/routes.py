from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import service
from app.auth.dependencies import CurrentUser
from app.config import Settings, get_settings
from app.database import get_session
from app.errors import EmailTakenError, InvalidCredentialsError
from app.schemas import AccessToken, LoginRequest, RegisterRequest, User

router = APIRouter(prefix="/api/auth", tags=["auth"])

DatabaseSession = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    request: RegisterRequest, session: DatabaseSession, settings: AppSettings
) -> AccessToken:
    try:
        return service.register(session, request, settings)
    except EmailTakenError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from error


@router.post("/login")
def log_in(request: LoginRequest, session: DatabaseSession, settings: AppSettings) -> AccessToken:
    try:
        return service.log_in(session, request, settings)
    except InvalidCredentialsError as error:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, str(error)) from error


@router.get("/me")
def get_me(user: CurrentUser) -> User:
    return User(id=user.id, email=user.email)
