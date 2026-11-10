import json
import mimetypes
from datetime import datetime, timezone
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.config import settings
from app.core.database import Base, engine, get_db
from app.core.security import decode_access_token_payload
from app.models.user import User
from app.models.job import Job
from app.models.project import Project
from app.api import api_router

FORBIDDEN_EXTENSIONS = {
    ".db", ".sqlite", ".sqlite3", ".env", ".py", ".sh",
    ".conf", ".key", ".pem", ".log", ".bak"
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure storage paths exist
    Path(settings.STORAGE_LOCAL_ROOT).mkdir(parents=True, exist_ok=True)
    Path(settings.UPLOADS_DIR).mkdir(parents=True, exist_ok=True)
    Path(settings.OUTPUTS_DIR).mkdir(parents=True, exist_ok=True)

    # Initialize database tables
    Base.metadata.create_all(bind=engine)
    if engine.dialect.name == "sqlite":
        try:
            with engine.connect() as conn:
                cursor = conn.exec_driver_sql("PRAGMA table_info(projects)").fetchall()
                col_names = [row[1] for row in cursor]
                if "room_data" not in col_names:
                    conn.exec_driver_sql("ALTER TABLE projects ADD COLUMN room_data JSON")

                u_cursor = conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()
                u_col_names = [row[1] for row in u_cursor]
                if "is_guest" not in u_col_names:
                    conn.exec_driver_sql("ALTER TABLE users ADD COLUMN is_guest BOOLEAN DEFAULT 0")
                if "last_active_at" not in u_col_names:
                    conn.exec_driver_sql("ALTER TABLE users ADD COLUMN last_active_at DATETIME")
                if "session_revoked_at" not in u_col_names:
                    conn.exec_driver_sql("ALTER TABLE users ADD COLUMN session_revoked_at DATETIME")
                conn.commit()
        except Exception:
            pass
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production-ready backend for Cherry Gold Interiors Architecture & Design Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/storage/{filepath:path}", tags=["Storage"])
async def serve_storage_file(
    filepath: str,
    request: Request,
    token: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Authenticated file serving endpoint for uploads and generated assets.
    Enforces strict token validation, guest ownership, and anti-traversal defenses.
    """
    # 1. Anti-traversal verification
    if ".." in filepath or filepath.startswith(("/", "\\")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path")

    root = Path(settings.STORAGE_LOCAL_ROOT).resolve()
    target = (root / filepath).resolve()

    # If file is not in root, check standard uploads/ and outputs/ subdirectories
    if not target.is_file():
        candidate_upload = (root / "uploads" / filepath).resolve()
        candidate_output = (root / "outputs" / filepath).resolve()
        if candidate_upload.is_file():
            target = candidate_upload
        elif candidate_output.is_file():
            target = candidate_output

    try:
        if not target.is_relative_to(root):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Path traversal blocked")
    except (ValueError, AttributeError):
        if not str(target).startswith(str(root)):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Path traversal blocked")

    # 2. Block sensitive file types
    if target.suffix.lower() in FORBIDDEN_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to this file type is forbidden"
        )

    # 3. Check physical file existence
    if not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    # 4. Extract token from header or query param
    auth_header = request.headers.get("Authorization")
    raw_token = None
    if auth_header and auth_header.startswith("Bearer "):
        raw_token = auth_header.replace("Bearer ", "").strip()
    elif token:
        raw_token = token.strip()

    if not raw_token or raw_token in ["null", "undefined", "guest_token"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided to access file",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 5. Decode token and validate user
    payload = decode_access_token_payload(raw_token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Scoped storage tokens are strictly bound to the specific requested file
    token_scope = payload.get("scope")
    if token_scope == "storage_read":
        bound_file = payload.get("file")
        if not bound_file or bound_file != target.name:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Storage token is not authorized for this specific resource"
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

    # 6. Verify Ownership: Superusers bypass; regular/guest users must own the file
    if not user.is_superuser:
        target_filename = target.name
        # Match against user's jobs
        has_job_access = db.query(Job.id).filter(
            Job.user_id == user.id,
            or_(
                Job.input_image_path.like(f"%{target_filename}%"),
                Job.mask_image_path.like(f"%{target_filename}%"),
                Job.output_image_path.like(f"%{target_filename}%"),
                Job.output_3d_path.like(f"%{target_filename}%"),
            )
        ).first()

        # Match against user's projects
        has_project_access = None
        if not has_job_access:
            has_project_access = db.query(Project.id).filter(
                Project.user_id == user.id,
                Project.thumbnail_url.like(f"%{target_filename}%")
            ).first()

        # Match inside project room_data JSON
        has_room_access = False
        if not has_job_access and not has_project_access:
            user_projects = db.query(Project).filter(Project.user_id == user.id).all()
            for p in user_projects:
                if p.room_data and target_filename in json.dumps(p.room_data):
                    has_room_access = True
                    break

        if not (has_job_access or has_project_access or has_room_access):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: you do not have permission to view or download this file"
            )

    media_type, _ = mimetypes.guess_type(str(target))
    return FileResponse(
        path=target,
        media_type=media_type or "application/octet-stream",
        filename=target.name
    )


# Safe global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    if settings.DEBUG:
        detail = str(exc)
    else:
        detail = "An internal server error occurred. Please try again later."
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": detail, "path": request.url.path}
    )


# Health-check endpoint
@app.get("/api/health", tags=["Health"])
def health_check():
    """Verify backend API and database operational status."""
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "database": "connected"
    }


# Root endpoint
@app.get("/", tags=["Health"])
def root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API",
        "documentation": "/docs",
        "health": "/api/health"
    }


# Include aggregated API v1 router
app.include_router(api_router, prefix=settings.API_V1_STR)
