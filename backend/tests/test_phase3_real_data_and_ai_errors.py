"""Tests for real-data validation, strict no-mock-data separation, OpenAI error mapping, and report generation."""

from fastapi.testclient import TestClient
import httpx
from openai import (
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    BadRequestError,
    PermissionDeniedError,
    RateLimitError,
)
import pytest

from app.core.config import Settings
from app.core.exceptions import AppException
from app.integrations.openai_client import OpenAIServiceClient
from app.main import app
from app.services.market_data.base import MarketDataError
from app.services.market_data.cache_service import market_cache
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields
from app.services.market_data.market_data_service import get_historical_fluctuations_and_performance
from app.services.market_data.yahoo_finance import YahooFinanceProvider

client = TestClient(app)


def test_ohlcv_validation_rejects_negative_and_duplicate_bars() -> None:
    bars, warnings = validate_ohlcv_bars(
        [
            {"timestamp": "2026-12-01", "open": 100, "high": 105, "low": 98, "close": 102, "volume": 1000},
            {"timestamp": "2026-12-01", "open": 100, "high": 105, "low": 98, "close": 102, "volume": 1000},
            {"timestamp": "2026-12-02", "open": -10, "high": 102, "low": 95, "close": -5, "volume": 500},
            {"timestamp": "2026-12-03", "open": 103, "high": 108, "low": 101, "close": 106, "volume": 1200},
        ],
        symbol="INFY",
        exchange="NSE",
        currency="INR",
    )
    assert len(bars) == 2
    assert len(warnings) == 2


def test_quote_validation_marks_missing_price_unavailable() -> None:
    q = validate_quote_fields(
        symbol="NIFTY50",
        display_name="NIFTY 50",
        exchange="NSE",
        currency="INR",
        price=None,
        previous_close=25000.0,
        timestamp=None,
        source="Yahoo Finance",
        classification="delayed",
    )
    assert q["available"] is False
    assert q["status_message"] == "Live market data unavailable"


def test_no_fake_data_returned_when_mock_disabled_and_provider_fails(monkeypatch: pytest.MonkeyPatch) -> None:
    market_cache.clear()
    prod_settings = Settings(APP_ENV="production", ENABLE_MOCK_DATA=False)

    def fail_history(self, symbol, exchange="NSE", period="3M"):
        raise MarketDataError("yahoo_finance", "Network unreachable")

    monkeypatch.setattr(YahooFinanceProvider, "get_historical_prices", fail_history)

    res = get_historical_fluctuations_and_performance(
        prod_settings, symbol="NIFTY50", exchange="NSE", period="1Y"
    )
    assert res["available"] is False
    assert res["status_message"] == "Live market data unavailable"
    assert res["bars"] == []


def test_openai_error_status_mapping(monkeypatch: pytest.MonkeyPatch) -> None:
    req = httpx.Request("POST", "https://api.openai.com/v1/chat/completions")
    resp_429 = httpx.Response(status_code=429, request=req)
    resp_401 = httpx.Response(status_code=401, request=req)
    resp_403 = httpx.Response(status_code=403, request=req)
    resp_400 = httpx.Response(status_code=400, request=req)

    ai_client = OpenAIServiceClient(Settings(OPENAI_API_KEY="test-key-not-real"))

    cases = [
        (
            RateLimitError("You have no credits remaining. billing credit_balance_exhausted", response=resp_429, body=None),
            429,
            "AI_PROVIDER_QUOTA_EXHAUSTED",
            False,
        ),
        (
            AuthenticationError("Invalid API key", response=resp_401, body=None),
            401,
            "AI_PROVIDER_AUTH_FAILED",
            False,
        ),
        (
            PermissionDeniedError("Forbidden model", response=resp_403, body=None),
            403,
            "AI_PROVIDER_FORBIDDEN",
            False,
        ),
        (
            BadRequestError("Bad schema", response=resp_400, body=None),
            422,
            "AI_INVALID_REQUEST",
            False,
        ),
        (APITimeoutError(request=req), 504, "AI_PROVIDER_TIMEOUT", True),
        (APIConnectionError(request=req), 503, "AI_PROVIDER_UNAVAILABLE", True),
    ]

    from pydantic import BaseModel

    class DummyOut(BaseModel):
        answer: str

    for idx, (exc_obj, expected_status, expected_code, expected_retry) in enumerate(cases):
        def raise_exc(*args, _e=exc_obj, **kwargs):
            raise _e

        monkeypatch.setattr(ai_client.client.chat.completions, "parse", raise_exc)
        with pytest.raises(AppException) as caught:
            ai_client.generate_structured(
                namespace="test",
                system_prompt="sys",
                user_prompt=f"unique-prompt-{idx}",
                response_model=DummyOut,
                use_cache=False,
            )
        assert caught.value.status_code == expected_status
        assert caught.value.code == expected_code
        assert caught.value.retryable is expected_retry


def test_generate_report_preserves_quant_when_ai_quota_exhausted(monkeypatch: pytest.MonkeyPatch) -> None:
    def fail_ai(*args, **kwargs):
        raise AppException(
            "Quota exhausted",
            status_code=429,
            code="AI_PROVIDER_QUOTA_EXHAUSTED",
            retryable=False,
        )

    monkeypatch.setattr("app.api.v1.endpoints.reports.generate_ai_stock_analysis", fail_ai)
    resp = client.post(
        "/api/v1/reports/generate",
        json={"subject_symbol": "INFY", "exchange": "NSE", "analysis_period": "3M", "include_ai": True},
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["ai_generated"] is False
    assert data["ai_status"] == "unavailable"
    assert data["ai_error"]["code"] == "AI_PROVIDER_QUOTA_EXHAUSTED"
    assert data["ai_error"]["retryable"] is False
    assert data["quantitative_metrics"]["available"] is True
