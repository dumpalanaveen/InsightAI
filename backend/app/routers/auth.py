import secrets
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, status
from google.auth import exceptions
from google.auth.transport.requests import Request
from google.oauth2 import id_token
from pydantic import BaseModel, EmailStr, Field, TypeAdapter, ValidationError
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.db import models
from app.schemas.user import UserCreate, UserLogin, UserOut, Token
from app.core.security import hash_password, verify_password, create_access_token
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class GoogleLogin(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)
    password: str | None = None


@router.get("/google/config")
def google_config():
    return {"client_id": settings.GOOGLE_CLIENT_ID}


@router.post("/google", response_model=Token)
def google_login(payload: GoogleLogin, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(503, "Google sign-in is unavailable")
    try:
        claims = id_token.verify_oauth2_token(
            payload.credential, Request(), audience=settings.GOOGLE_CLIENT_ID,
            clock_skew_in_seconds=15,
        )
    except exceptions.TransportError:
        raise HTTPException(503, "Google sign-in is temporarily unavailable") from None
    except (ValueError, exceptions.GoogleAuthError):
        raise HTTPException(401, "Invalid or expired Google credential") from None

    subject = claims.get("sub")
    if not subject or claims.get("email_verified") is not True:
        raise HTTPException(401, "A verified Google account is required")

    # Google's subject is stable even if the account's email changes.
    user = db.query(models.User).join(models.GoogleIdentity).filter(
        models.GoogleIdentity.subject == subject
    ).first()
    if not user:
        try:
            email = TypeAdapter(EmailStr).validate_python(claims.get("email"))
        except ValidationError:
            raise HTTPException(401, "Google did not provide a valid email") from None
        user = db.query(models.User).filter(func.lower(models.User.email) == email.lower()).first()
        if user:
            if db.query(models.GoogleIdentity).filter_by(user_id=user.id).first():
                raise HTTPException(409, "Use the Google account already linked to this email.")
            if not payload.password:
                raise HTTPException(409, detail={
                    "code": "password_required", "email": user.email,
                })
            if not verify_password(payload.password, user.hashed_password):
                raise HTTPException(401, "Incorrect InsightAI password.")
        else:
            user = models.User(
                email=email,
                full_name=claims.get("name") or email.split("@")[0],
                hashed_password=hash_password(secrets.token_urlsafe(32)),
            )
        try:
            db.add(user)
            db.flush()
            db.add(models.GoogleIdentity(subject=subject, user_id=user.id))
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Account already exists. Please sign in again.") from None
    picture = claims.get("picture")
    if picture:
        url = urlsplit(picture)
        if url.scheme == "https" and (url.hostname or "").endswith(".googleusercontent.com"):
            if user.photo:
                user.photo.url = picture
            else:
                user.photo = models.UserPhoto(url=picture)
    else:
        user.photo = None
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Account updated. Please sign in again.") from None
    return Token(access_token=create_access_token(subject=user.id), user=UserOut.model_validate(user))


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = models.User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id)
    return Token(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(subject=user.id)
    return Token(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(current_user: models.User = Depends(get_current_user)):
    return current_user
