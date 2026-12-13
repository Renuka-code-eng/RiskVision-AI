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
    PORT: int = 8000
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"
    ENABLE_MOCK_DATA: bool = False
    FRONTEND_URL: str = "http://localhost:5173"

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

    # AI Provider Configuration (Default: Google Gemini)
    AI_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.8-flash"

    # Legacy / Optional OpenAI Configuration (preserved for AI_PROVIDER=openai)
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # External Data Providers (Real-data first; mock disabled unless ENABLE_MOCK_DATA=true)
    MARKET_DATA_PROVIDER: str = "yahoo"
    MARKET_DATA_API_KEY: str = ""
    ALPHA_VANTAGE_API_KEY: str = ""
    TWELVE_DATA_API_KEY: str = ""
    FMP_API_KEY: str = ""
    NEWS_DATA_PROVIDER: str = "rss"
    NEWS_API_KEY: str = ""
    CLIMATE_DATA_PROVIDER: str = "nasa_eonet"
    CLIMATE_DATA_API_KEY: str = ""
    ECONOMIC_DATA_PROVIDER: str = "worldbank"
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

    @property
    def effective_cors_origins(self) -> List[str]:
        """Combine BACKEND_CORS_ORIGINS with FRONTEND_URL cleanly without duplicates."""
        origins = list(self.BACKEND_CORS_ORIGINS)
        if self.FRONTEND_URL and self.FRONTEND_URL.rstrip("/") not in {o.rstrip("/") for o in origins}:
            origins.append(self.FRONTEND_URL.rstrip("/"))
        return origins

    @property
    def is_mock_enabled(self) -> bool:
        """Return True ONLY when mock mode is explicitly opted into outside production."""
        return bool(self.ENABLE_MOCK_DATA) and self.active_environment.lower() != "production"

    @property
    def active_ai_model(self) -> str:
        """Return the model name for the active configured AI provider."""
        if (self.AI_PROVIDER or "gemini").strip().lower() == "openai":
            return self.OPENAI_MODEL or "gpt-4o-mini"
        return self.GEMINI_MODEL or "gemini-3.8-flash"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
