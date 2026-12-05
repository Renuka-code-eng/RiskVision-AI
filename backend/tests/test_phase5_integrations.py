"""Tests for Phase 5 external provider adapters, normalization, deduplication, and API feeds."""

from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx

from app.core.config import Settings
from app.integrations.base import ProviderError, ProviderMetadata
from app.integrations.normalizer import (
    deduplicate_records,
    normalize_global_event,
    normalize_news_article,
)
from app.integrations.providers import ConfigurableNewsProvider
from app.main import app

client = TestClient(app)


def test_news_normalization_handles_missing_values_and_invalid_timestamps() -> None:
    meta = ProviderMetadata(
        provider_key="test",
        provider_name="Test Provider",
        category="news",
        is_live=False,
        is_delayed=True,
    )
    # Missing URL should be safely rejected (returns None)
    assert normalize_news_article({"title": "Missing URL"}, meta) is None

    # Invalid timestamp should fall back safely without raising
    norm = normalize_news_article(
        {
            "title": "Market Volatility Update",
            "url": "https://example.com/article-1",
            "publishedAt": "not-a-valid-date",
            "category": "financial_markets",
        },
        meta,
    )
    assert norm is not None
    assert norm["category"] == "market"
    assert norm["publisher"] == "Test Provider"
    assert norm["is_delayed"] is True


def test_event_normalization_preserves_alleged_verification_status() -> None:
    meta = ProviderMetadata(
        provider_key="test_geo",
        provider_name="Test Geo",
        category="geopolitical",
        is_live=False,
        is_delayed=True,
    )
    alleged = normalize_global_event(
        {
            "title": "Unconfirmed Supply Disruption Claim",
            "description": "Initial report under investigation.",
            "event_type": "geopolitical",
            "verification_status": "alleged",
            "source_name": "Regional Press",
        },
        meta,
    )
    assert alleged is not None
    assert alleged["detailed_verification_status"] == "alleged"
    assert alleged["verification_status"] != "verified"


def test_deduplicate_records() -> None:
    items = [
        {"url": "https://a.com/1", "title": "One"},
        {"url": "https://a.com/1", "title": "One Duplicate"},
        {"url": "https://a.com/2", "title": "Two"},
    ]
    unique, removed = deduplicate_records(items, lambda r: r["url"])
    assert len(unique) == 2
    assert removed == 1


def test_news_provider_handles_rate_limit_gracefully() -> None:
    settings = Settings(NEWS_API_KEY="dummy-key", NEWS_DATA_PROVIDER="newsapi")
    provider = ConfigurableNewsProvider(settings)

    mock_resp = httpx.Response(status_code=429, request=httpx.Request("GET", "https://newsapi.org"))
    with patch("app.integrations.providers.httpx.get", return_value=mock_resp):
        try:
            provider.fetch_articles()
            assert False, "Expected ProviderError on 429"
        except ProviderError as exc:
            assert exc.is_rate_limit is True


def test_phase5_intelligence_and_stock_analytics_endpoints() -> None:
    news_resp = client.get("/api/v1/news/feed?category=geopolitics")
    assert news_resp.status_code == 200
    nb = news_resp.json()
    assert nb["success"] is True
    assert nb["freshness"]["is_delayed"] is True
    assert nb["freshness"]["provider_name"]

    events_resp = client.get("/api/v1/events/feed")
    assert events_resp.status_code == 200
    eb = events_resp.json()
    assert eb["total"] >= 3
    assert eb["freshness"]["last_updated_at"]

    country_resp = client.get("/api/v1/events/country-risk-feed")
    assert country_resp.status_code == 200
    assert country_resp.json()["total"] >= 4

    macro_resp = client.get("/api/v1/market/macro-feed")
    assert macro_resp.status_code == 200
    assert macro_resp.json()["total"] >= 3

    stock_resp = client.get("/api/v1/stocks/INFY/analytics?exchange=NSE&period=3M")
    assert stock_resp.status_code == 200
    sb = stock_resp.json()["data"]
    assert sb["symbol"] == "INFY"
    assert sb["volatility"]["annualized_volatility_percent"] > 0
    assert sb["risk_score"]["score"] is not None
    assert sb["freshness"]["provider_name"]
