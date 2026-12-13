"""FastAPI application entrypoint for RiskVision AI."""

from contextlib import asynccontextmanager
import logging
from typing import AsyncIterator

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.schemas.health import HealthResponse
from app.services.health_service import get_health_status

settings = get_settings()
configure_logging(debug=settings.DEBUG)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Application startup and shutdown lifecycle hooks."""
    logger.info("Starting %s (%s)", settings.APP_NAME, settings.APP_PHASE)
    yield
    logger.info("Shutting down %s", settings.APP_NAME)


def create_application() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    app = FastAPI(
        title=settings.APP_NAME,
        description=(
            f"{settings.APP_TAGLINE}\n\n"
            "Versioned REST API backed by Supabase PostgreSQL, Row Level Security, and Supabase Auth."
        ),
        version=settings.APP_VERSION,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.effective_cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept"],
    )

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    @app.get("/", tags=["Root"])
    def read_root() -> dict[str, str]:
        return {
            "name": settings.APP_NAME,
            "tagline": settings.APP_TAGLINE,
            "version": settings.APP_VERSION,
            "phase": settings.APP_PHASE,
            "docs_url": "/docs",
        }

    @app.get("/health", response_model=HealthResponse, tags=["Health"], summary="Root health check")
    def root_health(cfg: Settings = Depends(get_settings)) -> HealthResponse:
        """Top-level health endpoint verifying API and Supabase connectivity."""
        return get_health_status(cfg)

    return app


app = create_application()
