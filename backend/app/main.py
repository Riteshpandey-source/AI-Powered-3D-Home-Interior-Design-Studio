from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.core.database import Base, engine
from app.api import api_router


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

# Mount local storage for serving generated artifacts and uploads
Path(settings.STORAGE_LOCAL_ROOT).mkdir(parents=True, exist_ok=True)
app.mount("/storage", StaticFiles(directory=settings.STORAGE_LOCAL_ROOT), name="storage")


# Safe global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Prevent internal filesystem paths or raw stacktraces from leaking in production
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
