import os
from pathlib import Path
from typing import List, Union, Optional
from pydantic import AnyHttpUrl, field_validator, ValidationInfo
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ENV_PATH = str(BACKEND_DIR / ".env")


class Settings(BaseSettings):
    PROJECT_NAME: str = "Cherry Gold Interiors"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Security
    SECRET_KEY: str = "placeholder_dev_secret_key_change_in_production_min32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # Database
    DATABASE_URL: str = "sqlite:///./storage/luwai_dev.db"

    # Storage paths
    STORAGE_LOCAL_ROOT: str = str(BACKEND_DIR / "storage")
    MAX_UPLOAD_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB

    # CORS: Explicitly configure development and production origins (No wildcard '*')
    CORS_ORIGINS: Union[str, List[str]] = (
        "http://localhost:5173,http://localhost:5174,"
        "http://127.0.0.1:5173,http://127.0.0.1:5174,"
        "http://localhost:3000,https://srv1316315.hstgr.cloud"
    )

    # AI Configuration (Self-Hosted & Free-Tier Serverless)
    AI_DEVICE: str = "cpu"
    AI_MAX_CONCURRENT_JOBS: int = 2
    HF_TOKEN: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    AI_TIMEOUT_SECONDS: int = 45

    model_config = SettingsConfigDict(
        env_file=ENV_PATH,
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    @field_validator("SECRET_KEY", mode="after")
    @classmethod
    def validate_secret_key(cls, v: str, info: ValidationInfo) -> str:
        env = str(info.data.get("ENVIRONMENT", "development")).lower()
        if env == "production":
            insecure_markers = ["placeholder", "change_in_production", "dev_secret", "secret", "123456", "admin"]
            if any(marker in v.lower() for marker in insecure_markers) or len(v) < 32:
                raise ValueError(
                    "FATAL SECURITY CONFIGURATION: Insecure or default SECRET_KEY detected in production! "
                    "A cryptographically random secret of at least 32 characters must be configured in environment."
                )
        return v

    @field_validator("DATABASE_URL", mode="after")
    @classmethod
    def resolve_database_url(cls, v: str) -> str:
        if v.startswith("sqlite:///./"):
            rel_path = v.replace("sqlite:///./", "")
            abs_path = (BACKEND_DIR / rel_path).resolve().as_posix()
            return f"sqlite:///{abs_path}"
        return v

    @field_validator("STORAGE_LOCAL_ROOT", mode="after")
    @classmethod
    def resolve_storage_root(cls, v: str) -> str:
        p = Path(v)
        if not p.is_absolute():
            p = BACKEND_DIR / p
        return str(p)

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            origins = [origin.strip() for origin in v.split(",") if origin.strip()]
        elif isinstance(v, list):
            origins = [str(origin).strip() for origin in v if str(origin).strip()]
        else:
            origins = []

        # Strict security: Disallow wildcard '*' because credentials are enabled
        safe_origins = [o for o in origins if o != "*"]
        if not safe_origins:
            safe_origins = [
                "http://localhost:5173",
                "http://localhost:5174",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5174",
                "http://localhost:3000",
                "https://srv1316315.hstgr.cloud"
            ]
        return safe_origins

    @property
    def UPLOADS_DIR(self) -> Path:
        root = Path(self.STORAGE_LOCAL_ROOT)
        if not root.is_absolute():
            root = BACKEND_DIR / root
        path = root / "uploads"
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def OUTPUTS_DIR(self) -> Path:
        root = Path(self.STORAGE_LOCAL_ROOT)
        if not root.is_absolute():
            root = BACKEND_DIR / root
        path = root / "outputs"
        path.mkdir(parents=True, exist_ok=True)
        return path


settings = Settings()
