"""Smoke tests for Phase 2 backend health, OpenAPI docs, and Supabase client setup."""

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.supabase_client import get_supabase_client
from app.main import app

client = TestClient(app)


def test_read_root() -> None:
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "RiskVision AI API"
    assert payload["docs_url"] == "/docs"


def test_root_and_v1_health_endpoints() -> None:
    for path in ("/health", "/api/v1/health"):
        response = client.get(path)
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "healthy"
        assert payload["service"] == "riskvision-ai-backend"
        assert payload["subsystems"]["api"] == "operational"
        assert payload["supabase"]["configured"] is True
        assert payload["supabase"]["project_id"] == "lcotesaylzjlcfajvnzi"


def test_swagger_and_openapi_accessible() -> None:
    docs_resp = client.get("/docs")
    assert docs_resp.status_code == 200
    schema_resp = client.get("/openapi.json")
    assert schema_resp.status_code == 200
    paths = schema_resp.json()["paths"]
    for prefix in (
        "/health",
        "/api/v1/auth/login",
        "/api/v1/users/me/profile",
        "/api/v1/market/indices",
        "/api/v1/stocks/companies",
        "/api/v1/portfolios",
        "/api/v1/risk/assessments",
        "/api/v1/news/articles",
        "/api/v1/events/global",
        "/api/v1/ai/conversations",
        "/api/v1/scenarios",
        "/api/v1/reports",
        "/api/v1/watchlists",
        "/api/v1/alerts",
    ):
        assert prefix in paths


def test_supabase_client_initializes() -> None:
    settings = get_settings()
    sb = get_supabase_client(settings)
    assert sb is not None
    assert settings.SUPABASE_PROJECT_ID == "lcotesaylzjlcfajvnzi"
