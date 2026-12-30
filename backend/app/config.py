import json
import os
import secrets
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


def _normalize_database_url(url: str) -> str:
    """
    Normalize PostgreSQL URLs to SQLAlchemy's explicit psycopg (v3) driver format
    while preserving SSL/security query parameters (e.g. sslmode=require for Neon).
    """
    cleaned = (url or "").strip()
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql+psycopg://", 1)
    if cleaned.startswith("postgresql://"):
        return cleaned.replace("postgresql://", "postgresql+psycopg://", 1)
    return cleaned


def _parse_origins(raw: str, frontend_url: str = "") -> List[str]:
    origins: List[str] = []
    text = (raw or "").strip()
    if text:
        if text.startswith("["):
            try:
                parsed = json.loads(text)
                if isinstance(parsed, list):
                    origins.extend(str(item).strip().rstrip("/") for item in parsed if str(item).strip())
            except json.JSONDecodeError:
                pass
        if not origins:
            origins.extend(part.strip().rstrip("/") for part in text.split(",") if part.strip())

    if frontend_url:
        cleaned = frontend_url.strip().rstrip("/")
        if cleaned and cleaned not in origins:
            origins.append(cleaned)

    return list(dict.fromkeys(origins))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    PROJECT_NAME: str = "Smart File Cleanup & Duplicate Detector"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"

    # Database (SQLite locally, PostgreSQL in production via DATABASE_URL)
    DATABASE_URL: str = "sqlite:///./smart_file_cleanup.db"

    # JWT Authentication (always provide SECRET_KEY via env in production)
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Persistent Storage Directories (mount a Render Persistent Disk here in production)
    QUARANTINE_DIR: str = os.path.abspath("./.quarantine_vault")
    UPLOAD_DIR: str = os.path.abspath("./user_uploads")
    DEFAULT_RESTORE_WINDOW_DAYS: int = 30

    # Production CORS (comma-separated URLs or JSON list)
    FRONTEND_URL: str = "https://smart-file-cleanup.vercel.app"
    CORS_ORIGINS: str = (
        "https://smart-file-cleanup.vercel.app,"
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:3000,"
        "http://127.0.0.1:3000"
    )

    # Optional initial admin seed (leave empty to register first admin via UI)
    DEFAULT_ADMIN_EMAIL: str = ""
    DEFAULT_ADMIN_PASSWORD: str = ""
    DEFAULT_ADMIN_NAME: str = "Enterprise Admin"

    def model_post_init(self, __context) -> None:
        self.DATABASE_URL = _normalize_database_url(self.DATABASE_URL)
        self.QUARANTINE_DIR = os.path.abspath(self.QUARANTINE_DIR)
        self.UPLOAD_DIR = os.path.abspath(self.UPLOAD_DIR)
        if not self.SECRET_KEY:
            # Generate a cryptographically strong runtime key if none is configured
            self.SECRET_KEY = secrets.token_urlsafe(48)

    @property
    def cors_origins_list(self) -> List[str]:
        origins = _parse_origins(self.CORS_ORIGINS, self.FRONTEND_URL)
        if not origins:
            return ["http://localhost:5173", "http://127.0.0.1:5173"]
        return origins

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() in {"production", "prod"} or bool(os.getenv("RENDER"))


settings = Settings()
