import os
import json
import uuid
import secrets
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.database import get_db
from app.core.security import (
    verify_password, get_password_hash, create_access_token, create_storage_token
)
from app.models.user import User
from app.models.job import Job
from app.models.project import Project
from app.schemas.user import UserCreate, UserLogin, UserOut, UserUpdate, Token
from app.api.deps import get_current_active_user, get_current_user
from app.core.rate_limit import guest_session_limiter

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/guest-session",
    response_model=Token,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(guest_session_limiter)]
)
def create_guest_session(db: Session = Depends(get_db)):
    """
    Generate an isolated, cryptographically secure anonymous guest session.
    No email or password required. Never grants superuser privileges.
    """
    session_uuid = uuid.uuid4().hex[:12]
    random_secret = secrets.token_urlsafe(32)
    guest_email = f"guest_{session_uuid}@guest.cherrygoldinteriors.com"
    
    guest_user = User(
        email=guest_email,
        hashed_password=get_password_hash(random_secret),
        full_name=f"Studio Guest #{session_uuid[:6].upper()}",
        is_active=True,
        is_superuser=False,
        is_guest=True,
        last_active_at=datetime.now(timezone.utc)
    )
    db.add(guest_user)
    db.commit()
    db.refresh(guest_user)

    # 30-day token lifetime for guest session
    expires_delta = timedelta(days=30)
    token = create_access_token(
        subject=guest_user.id,
        expires_delta=expires_delta,
        extra_claims={"is_guest": True}
    )
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(guest_user))


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    """Register a new user account."""
    existing_user = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists"
        )
    
    new_user = User(
        email=user_in.email.lower(),
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(subject=new_user.id)
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(new_user))


@router.post("/login", response_model=Token)
def login(user_in: UserLogin, db: Session = Depends(get_db)):
    """Authenticate with email and password."""
    user = db.query(User).filter(User.email == user_in.email.lower()).first()
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user account"
        )

    token = create_access_token(subject=user.id)
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(user))


@router.post("/token", response_model=Token)
def login_form(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """OAuth2 compatible token login for Swagger UI."""
    user = db.query(User).filter(User.email == form_data.username.lower()).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(subject=user.id)
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_active_user)):
    """Retrieve current authenticated user profile."""
    return current_user


@router.put("/me", response_model=UserOut)
def update_current_user(
    update_in: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update profile details or password."""
    if update_in.full_name is not None:
        current_user.full_name = update_in.full_name
    if update_in.password is not None:
        current_user.hashed_password = get_password_hash(update_in.password)

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/revoke-session", status_code=status.HTTP_200_OK)
def revoke_session(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Revoke the caller's active session token server-side.
    Invalidates any tokens issued for this session.
    """
    current_user.session_revoked_at = datetime.now(timezone.utc)
    if current_user.is_guest:
        current_user.is_active = False
    db.commit()
    return {
        "status": "revoked",
        "message": "Session has been revoked successfully"
    }


@router.get("/storage-token")
def issue_storage_token(
    file: str = Query(..., description="Target filename or path"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Issue a short-lived (15-minute), resource-scoped token to view or download a specific file.
    Enforces ownership validation before token issuance.
    """
    clean_file = os.path.basename(file.replace("\\", "/"))
    if not current_user.is_superuser:
        has_job_access = db.query(Job.id).filter(
            Job.user_id == current_user.id,
            or_(
                Job.input_image_path.like(f"%{clean_file}%"),
                Job.mask_image_path.like(f"%{clean_file}%"),
                Job.output_image_path.like(f"%{clean_file}%"),
                Job.output_3d_path.like(f"%{clean_file}%"),
            )
        ).first()

        has_project_access = None
        if not has_job_access:
            has_project_access = db.query(Project.id).filter(
                Project.user_id == current_user.id,
                Project.thumbnail_url.like(f"%{clean_file}%")
            ).first()

        has_room_access = False
        if not has_job_access and not has_project_access:
            user_projects = db.query(Project).filter(Project.user_id == current_user.id).all()
            for p in user_projects:
                if p.room_data and clean_file in json.dumps(p.room_data):
                    has_room_access = True
                    break

        if not (has_job_access or has_project_access or has_room_access):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: you do not have permission to view or download this file"
            )

    token = create_storage_token(current_user.id, clean_file, expires_minutes=15)
    return {
        "storage_token": token,
        "expires_in": 900,
        "file": clean_file
    }
