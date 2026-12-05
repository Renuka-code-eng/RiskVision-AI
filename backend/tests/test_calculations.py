"""Unit tests validating Phase 4 quantitative financial calculations and API endpoints."""

import math

from fastapi.testclient import TestClient
import numpy as np
import pandas as pd
import pytest

from app.calculations import (
    classify_risk_score,
    compute_beta,
    compute_composite_risk_score,
    compute_drawdown,
    compute_expected_credit_loss,
    compute_expected_shortfall,
    compute_liquidity_analytics,
    compute_portfolio_analytics,
    compute_returns_from_prices,
    compute_sharpe_ratio,
    compute_var,
    compute_volatility,
)
from app.core.exceptions import AppException
from app.main import app

client = TestClient(app)


def test_simple_and_log_returns_exact() -> None:
    prices = [100.0, 110.0, 99.0]
    simple = compute_returns_from_prices(prices, method="simple")
    assert simple["return_values"] == pytest.approx([0.10, -0.10], abs=1e-6)
    assert simple["total_return"] == pytest.approx(-0.01, abs=1e-6)

    log_ret = compute_returns_from_prices(prices, method="log")
    assert log_ret["return_values"][0] == pytest.approx(math.log(1.1), abs=1e-6)
    assert log_ret["return_values"][1] == pytest.approx(math.log(0.9), abs=1e-6)


def test_price_cleaning_duplicates_invalid_and_splits() -> None:
    prices = [100.0, 105.0, -5.0, 220.0]
    timestamps = ["2026-01-01", "2026-01-01", "2026-01-02", "2026-01-03"]
    # Duplicate 2026-01-01 keeps 105.0; -5.0 dropped -> [105.0, 220.0]
    res = compute_returns_from_prices(prices, timestamps=timestamps, method="simple")
    assert res["observations"] == 1
    assert res["total_return"] == pytest.approx((220.0 / 105.0) - 1.0, abs=1e-6)
    assert len(res["warnings"]) >= 2


def test_volatility_annualization_manual() -> None:
    # Prices yielding returns [+0.1, -0.1, +0.1, -0.1] -> std(ddof=1)
    prices = [100.0, 110.0, 99.0, 108.9, 98.01]
    vol = compute_volatility(prices, trading_periods_per_year=252, rolling_window=2)
    rets = np.array([0.1, -0.1, 0.1, -0.1])
    expected_std = float(np.std(rets, ddof=1))
    assert vol["period_volatility"] == pytest.approx(expected_std, abs=1e-5)
    assert vol["annualized_volatility"] == pytest.approx(expected_std * math.sqrt(252), abs=1e-4)


def test_beta_and_zero_variance_guard() -> None:
    asset = pd.Series([0.02, -0.01, 0.03, 0.01])
    bench = pd.Series([0.01, -0.005, 0.015, 0.005])
    # Asset is exactly 2x benchmark -> Beta must be 2.0
    res = compute_beta(asset, bench)
    assert res["beta"] == pytest.approx(2.0, abs=1e-6)

    flat_bench = pd.Series([0.0, 0.0, 0.0, 0.0])
    zero_res = compute_beta(asset, flat_bench)
    assert zero_res["beta"] is None
    assert "zero" in zero_res["warnings"][0].lower()


def test_sharpe_ratio_manual() -> None:
    rets = pd.Series([0.001, 0.002, 0.001, 0.002])
    res = compute_sharpe_ratio(rets, risk_free_rate=0.05, trading_periods_per_year=252)
    ann_ret = 0.0015 * 252
    ann_vol = float(rets.std(ddof=1)) * math.sqrt(252)
    assert res["sharpe_ratio"] == pytest.approx((ann_ret - 0.05) / ann_vol, abs=1e-4)


def test_drawdown_peak_trough_and_recovery() -> None:
    prices = [100.0, 120.0, 90.0, 105.0, 125.0]
    timestamps = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", "2026-01-05"]
    dd = compute_drawdown(prices, timestamps=timestamps)
    # Peak 120 -> Trough 90 => -25%
    assert dd["max_drawdown_percent"] == pytest.approx(-25.0, abs=1e-4)
    assert dd["drawdown_start_date"] == "2026-01-02"
    assert dd["trough_date"] == "2026-01-03"
    assert dd["recovery_date"] == "2026-01-05"
    assert dd["recovery_duration_periods"] == 3


def test_var_and_expected_shortfall_three_methods() -> None:
    rets = [-0.04, -0.025, -0.015, -0.005, 0.002, 0.008, 0.012, 0.018, 0.021, 0.03]
    for method in ("historical", "parametric", "monte_carlo"):
        v95 = compute_var(rets, method=method, confidence_level=0.95, portfolio_value=100_000.0)
        es95 = compute_expected_shortfall(
            rets, method=method, confidence_level=0.95, portfolio_value=100_000.0
        )
        assert v95["estimated_loss"] >= 0
        assert es95["estimated_loss"] >= v95["estimated_loss"] - 1e-2
        v99 = compute_var(rets, method=method, confidence_level=0.99, portfolio_value=100_000.0)
        assert v99["estimated_loss"] >= v95["estimated_loss"] - 1e-2


def test_portfolio_analytics_and_risk_contribution_sum() -> None:
    positions = [
        {"symbol": "AAA", "quantity": 10, "current_price": 100, "sector": "Tech", "asset_class": "Equity", "country": "India"},
        {"symbol": "BBB", "quantity": 10, "current_price": 100, "sector": "Bank", "asset_class": "Equity", "country": "India"},
    ]
    returns_map = {
        "AAA": [0.01, -0.02, 0.015, 0.005, -0.01],
        "BBB": [-0.005, 0.012, 0.008, -0.004, 0.006],
    }
    res = compute_portfolio_analytics(positions, returns_map)
    assert res["portfolio_value"] == 2000.0
    assert res["concentration"]["herfindahl_index"] == pytest.approx(0.5, abs=1e-4)
    rc_sum = sum(item["risk_share_percent"] for item in res["risk_contributions"])
    assert rc_sum == pytest.approx(100.0, abs=0.1)


def test_credit_ecl_and_liquidity_and_risk_scoring() -> None:
    ecl = compute_expected_credit_loss(0.02, 0.45, 1_000_000.0, currency="INR")
    assert ecl["expected_credit_loss"] == pytest.approx(9000.0, abs=1e-2)

    liq = compute_liquidity_analytics([100, 102, 101, 103], [1000, 1200, 1100, 1300])
    assert liq["average_daily_volume"] == pytest.approx(1150.0, abs=1e-2)
    assert liq["bid_ask_spread_bps"] is None
    assert "not supplied" in liq["warnings"][0].lower()

    assert classify_risk_score(15).band_label == "Very Low"
    assert classify_risk_score(35).band_label == "Low"
    assert classify_risk_score(55).band_label == "Moderate"
    assert classify_risk_score(75).band_label == "High"
    assert classify_risk_score(95).band_label == "Critical"

    scored = compute_composite_risk_score(annualized_volatility_pct=25.0, beta=1.0)
    assert scored["data_coverage"] == 0.4
    assert scored["score"] is not None

    with pytest.raises(AppException):
        compute_returns_from_prices([100.0])


def test_analytics_api_endpoints() -> None:
    prices_payload = {
        "prices": [100.0, 103.0, 101.0, 105.0, 108.0, 106.0, 112.0],
        "benchmark_prices": [200.0, 202.0, 201.0, 204.0, 206.0, 205.0, 209.0],
        "period": "1M",
    }
    for ep in (
        "/api/v1/analytics/stocks/performance",
        "/api/v1/analytics/stocks/volatility",
        "/api/v1/analytics/stocks/drawdown",
        "/api/v1/analytics/stocks/risk",
    ):
        resp = client.post(ep, json=prices_payload)
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert body["success"] is True
        assert body["meta"]["calculation_timestamp"]

    var_resp = client.post(
        "/api/v1/analytics/portfolio/var",
        json={"returns": [-0.03, -0.01, 0.01, 0.02, -0.02], "method": "parametric"},
    )
    assert var_resp.status_code == 200

    es_resp = client.post(
        "/api/v1/analytics/portfolio/expected-shortfall",
        json={"returns": [-0.03, -0.01, 0.01, 0.02, -0.02], "method": "historical"},
    )
    assert es_resp.status_code == 200

    ecl_resp = client.post(
        "/api/v1/analytics/credit",
        json={"probability_of_default": 0.01, "loss_given_default": 0.5, "exposure_at_default": 500000},
    )
    assert ecl_resp.status_code == 200
    assert ecl_resp.json()["value"] == 2500.0
