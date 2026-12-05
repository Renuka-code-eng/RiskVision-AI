"""Application configuration powered by Pydantic Settings."""

from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-driven settings for the RiskVision AI backend."""

    APP_NAME: str = "RiskVision AI API"
    APP_TAGLINE: str = "See Beyond the Market. Understand Every Risk."
    APP_VERSION: str = "0.2.0"
    APP_PHASE: str = "Phase 2 - Database, Supabase & FastAPI Backend"
    APP_ENV: str = "development"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Supabase configuration (supports both modern publishable/secret and legacy anon/service_role names)
    SUPABASE_PROJECT_ID: str = ""
    SUPABASE_URL: str = ""
    SUPABASE_PUBLISHABLE_KEY: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SECRET_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    DATABASE_URL: str = ""

    # OpenAI (Phase 6)
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # External Data Providers (Phases 3 & 5)
    MARKET_DATA_PROVIDER: str = "unconfigured"
    MARKET_DATA_API_KEY: str = ""
    NEWS_DATA_PROVIDER: str = "unconfigured"
    NEWS_API_KEY: str = ""
    CLIMATE_DATA_PROVIDER: str = "unconfigured"
    CLIMATE_DATA_API_KEY: str = ""
    ECONOMIC_DATA_PROVIDER: str = "unconfigured"
    ECONOMIC_DATA_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def effective_public_key(self) -> str:
        """Return publishable key, falling back to legacy anon key if configured."""
        return self.SUPABASE_PUBLISHABLE_KEY or self.SUPABASE_ANON_KEY

    @property
    def effective_service_key(self) -> str:
        """Return server-side secret key, falling back to legacy service_role key."""
        return self.SUPABASE_SECRET_KEY or self.SUPABASE_SERVICE_ROLE_KEY

    @property
    def active_environment(self) -> str:
        """Return normalized environment name."""
        return self.APP_ENV or self.ENVIRONMENT


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
