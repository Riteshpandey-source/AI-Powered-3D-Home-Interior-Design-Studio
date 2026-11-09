from typing import Optional
from fastapi import Depends, HTTPException, status, UploadFile
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import decode_access_token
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
    # 1. If a valid JWT token was passed, attempt to decode and use it
    if token and token not in ["guest_token", "null", "undefined"]:
        sub = decode_access_token(token)
        if sub:
            try:
                user_id = int(sub)
                user = db.query(User).filter(User.id == user_id).first()
                if user and user.is_active:
                    return user
            except (ValueError, Exception):
                pass

    # 2. Direct Studio Access (No Login Barrier): Automatically resolve to active studio user
    default_user = db.query(User).filter(User.email == "designer@cherrygoldinteriors.com").first()
    if not default_user:
        default_user = db.query(User).first()
    if not default_user:
        from app.core.security import get_password_hash
        default_user = User(
            email="designer@cherrygoldinteriors.com",
            hashed_password=get_password_hash("CherryGold2026!"),
            full_name="Cherry Gold Studio Designer",
            is_active=True,
            is_superuser=True
        )
        db.add(default_user)
        db.commit()
        db.refresh(default_user)

    return default_user


def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user account"
        )
    return current_user


def get_optional_user(
    db: Session = Depends(get_db),
    token: Optional[str] = Depends(oauth2_scheme)
) -> Optional[User]:
    if not token:
        return None
    sub = decode_access_token(token)
    if not sub:
        return None
    try:
        user_id = int(sub)
        return db.query(User).filter(User.id == user_id, User.is_active == True).first()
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
