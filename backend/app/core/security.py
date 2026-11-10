import os
import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any, Optional, Union, Dict
import bcrypt
from jose import jwt, JWTError

# Compatibility shim for bcrypt >= 4.1.0 with passlib 1.7.4
if not hasattr(bcrypt, "__about__"):
    class _BcryptAbout:
        __version__ = getattr(bcrypt, "__version__", "4.1.3")
    bcrypt.__about__ = _BcryptAbout()

from passlib.context import CryptContext
from app.core.config import settings

# CryptContext with bcrypt
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        # Fallback if bcrypt has unexpected length or version issues
        if hashed_password.startswith("sha256$"):
            _, salt, hash_val = hashed_password.split("$")
            computed = hashlib.sha256((plain_password + salt).encode("utf-8")).hexdigest()
            return hmac.compare_digest(computed, hash_val)
        return False


def get_password_hash(password: str) -> str:
    try:
        return pwd_context.hash(password)
    except Exception:
        # Fallback hashing
        salt = os.urandom(16).hex()
        hash_val = hashlib.sha256((password + salt).encode("utf-8")).hexdigest()
        return f"sha256${salt}${hash_val}"


def create_access_token(
    subject: Union[str, Any],
    expires_delta: Optional[timedelta] = None,
    extra_claims: Optional[Dict[str, Any]] = None
) -> str:
    now_utc = datetime.now(timezone.utc)
    if expires_delta:
        expire = now_utc + expires_delta
    else:
        expire = now_utc + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
    to_encode: Dict[str, Any] = {
        "exp": expire,
        "iat": int(now_utc.timestamp()),
        "sub": str(subject)
    }
    if extra_claims:
        to_encode.update(extra_claims)
    encoded_jwt = jwt.encode(
        to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM
    )
    return encoded_jwt


def decode_access_token_payload(token: str) -> Optional[Dict[str, Any]]:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        return payload
    except JWTError:
        return None


def decode_access_token(token: str) -> Optional[str]:
    payload = decode_access_token_payload(token)
    if payload:
        return payload.get("sub")
    return None


def create_storage_token(
    subject: Union[str, Any],
    file_name: str,
    expires_minutes: int = 15
) -> str:
    """
    Generate a short-lived (15-minute), resource-scoped token for secure media viewing.
    Bound specifically to the specified filename and cannot be used for API actions.
    """
    now_utc = datetime.now(timezone.utc)
    expire = now_utc + timedelta(minutes=expires_minutes)
    clean_file = os.path.basename(file_name.replace("\\", "/"))
    to_encode: Dict[str, Any] = {
        "exp": expire,
        "iat": int(now_utc.timestamp()),
        "sub": str(subject),
        "scope": "storage_read",
        "file": clean_file
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
