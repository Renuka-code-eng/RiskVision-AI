"""Tests for API validation, error envelopes, unauthorized requests, CORS, and metadata."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_protected_routes_reject_missing_token() -> None:
    protected_paths = [
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/users/me/profile"),
        ("GET", "/api/v1/portfolios"),
        ("GET", "/api/v1/watchlists"),
        ("GET", "/api/v1/scenarios"),
        ("GET", "/api/v1/reports"),
        ("GET", "/api/v1/alerts"),
        ("GET", "/api/v1/ai/conversations"),
        ("GET", "/api/v1/risk/assessments"),
    ]
    for method, path in protected_paths:
        resp = client.request(method, path)
        assert resp.status_code == 401, f"{method} {path} returned {resp.status_code}"
        body = resp.json()
        assert body["success"] is False
        assert body["error"]["code"] == "missing_token"


def test_protected_route_rejects_invalid_bearer_token() -> None:
    resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert resp.status_code == 401
    body = resp.json()
    assert body["success"] is False
    assert body["error"]["code"] in {"invalid_token", "token_expired"}


def test_request_validation_error_envelope() -> None:
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": "not-an-email", "password": "short", "full_name": "A"},
    )
    assert resp.status_code == 422
    body = resp.json()
    assert body["success"] is False
    assert body["error"]["code"] == "validation_error"
    assert isinstance(body["error"]["details"], list)


def test_cors_allows_configured_origin_and_blocks_unknown() -> None:
    allowed = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://untrusted-origin.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert blocked.headers.get("access-control-allow-origin") is None


def test_providers_metadata_does_not_leak_secrets() -> None:
    resp = client.get("/api/v1/meta/providers")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert set(data.keys()) == {"market_data", "news", "climate", "economic", "ai"}
    serialized = str(data).lower()
    assert "api_key" not in serialized
    assert "sb_secret" not in serialized
