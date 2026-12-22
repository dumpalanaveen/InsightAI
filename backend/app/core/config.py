"""
Centralized application configuration.
All environment-driven values are declared here — never hardcode secrets
elsewhere in the codebase.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Core
    APP_NAME: str = "InsightAI"
    ENV: str = "development"
    DEBUG: bool = True

    # Security
    SECRET_KEY: str = "dev-secret-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Database
    DATABASE_URL: str = "sqlite:///./storage/insightai.db"

    # Gemini
    GOOGLE_API_KEY: str = ""
    GOOGLE_CLIENT_ID: str = "995468025212-1hpevpdaug777mpfvksjfh9rn05lcf8t.apps.googleusercontent.com"
    GEMINI_MODEL: str = "gemini-1.5-pro"
    GEMINI_EMBEDDING_MODEL: str = "models/embedding-001"

    # Vector store
    CHROMA_PERSIST_DIR: str = "./storage/chroma_db"

    # File storage
    UPLOAD_DIR: str = "./storage/uploads"
    REPORT_DIR: str = "./storage/reports"
    MAX_UPLOAD_MB: int = 25

    # CORS
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
