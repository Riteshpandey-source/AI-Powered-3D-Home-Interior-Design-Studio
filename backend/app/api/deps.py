from datetime import datetime, timezone
from typing import Optional
from fastapi import Depends, HTTPException, status, UploadFile
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import decode_access_token, decode_access_token_payload
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login",
    auto_error=False
)

ALLOWED_IMAGE_MIMES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/jpg"
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def get_current_user(
    db: Session = Depends(get_db),
    token: Optional[str] = Depends(oauth2_scheme)
) -> User:
    if not token or token in ["null", "undefined", "guest_token"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token_payload(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Scoped storage tokens cannot be used to authenticate general API calls
    if payload.get("scope") == "storage_read":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Storage-scoped tokens cannot be used for general API actions",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token subject",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user account or revoked session",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Validate session revocation
    if user.session_revoked_at:
        revoked_ts = (
            user.session_revoked_at.replace(tzinfo=timezone.utc).timestamp()
            if user.session_revoked_at.tzinfo is None
            else user.session_revoked_at.timestamp()
        )
        token_iat = payload.get("iat")
        if token_iat is None or token_iat < (revoked_ts - 1):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication token has been revoked",
                headers={"WWW-Authenticate": "Bearer"},
            )

    # Touch last_active_at for guest session sliding window
    if getattr(user, "is_guest", False):
        try:
            user.last_active_at = datetime.now(timezone.utc)
            db.commit()
        except Exception:
            pass

    return user


def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user account"
        )
    return current_user


def get_current_active_superuser(
    current_user: User = Depends(get_current_active_user)
) -> User:
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required"
        )
    return current_user


def get_optional_user(
    db: Session = Depends(get_db),
    token: Optional[str] = Depends(oauth2_scheme)
) -> Optional[User]:
    if not token or token in ["null", "undefined", "guest_token"]:
        return None
    payload = decode_access_token_payload(token)
    if not payload or not payload.get("sub"):
        return None
    if payload.get("scope") == "storage_read":
        return None
    try:
        user_id = int(payload["sub"])
        user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
        if not user:
            return None
        if user.session_revoked_at:
            revoked_ts = (
                user.session_revoked_at.replace(tzinfo=timezone.utc).timestamp()
                if user.session_revoked_at.tzinfo is None
                else user.session_revoked_at.timestamp()
            )
            token_iat = payload.get("iat")
            if token_iat is None or token_iat < (revoked_ts - 1):
                return None
        return user
    except Exception:
        return None


def validate_image_upload(file: UploadFile) -> None:
    """Validate image content type and extension."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing uploaded filename"
        )

    ext = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    if file.content_type and file.content_type not in ALLOWED_IMAGE_MIMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image type '{file.content_type}'. Allowed: {', '.join(ALLOWED_IMAGE_MIMES)}"
        )
