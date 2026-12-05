"""Liquidity analytics: ADV, turnover, Amihud illiquidity proxy, trend, and optional spread."""

from typing import Dict, List, Optional, Sequence

import numpy as np
import pandas as pd

from app.core.exceptions import AppException


def compute_liquidity_analytics(
    closes: Sequence[float],
    volumes: Sequence[float],
    bid_prices: Optional[Sequence[float]] = None,
    ask_prices: Optional[Sequence[float]] = None,
) -> Dict[str, object]:
    """Compute liquidity metrics from observed price & volume series without inventing depth."""
    if len(closes) < 2 or len(volumes) < 2 or len(closes) != len(volumes):
        raise AppException(
            "Matched price and volume series with at least 2 observations are required",
            code="invalid_input",
        )

    df = pd.DataFrame(
        {"close": list(closes), "volume": list(volumes)}, dtype="float64"
    ).replace([np.inf, -np.inf], np.nan).dropna()

    df = df[(df["close"] > 0) & (df["volume"] >= 0)]
    if len(df) < 2:
        raise AppException("Insufficient valid positive price/volume rows", code="insufficient_data")

    warnings: List[str] = []
    avg_daily_volume = float(df["volume"].mean())
    latest_volume = float(df["volume"].iloc[-1])
    turnover_series = df["close"] * df["volume"]
    avg_daily_turnover = float(turnover_series.mean())
    latest_turnover = float(turnover_series.iloc[-1])

    # Amihud illiquidity proxy: mean(|R_t| / Turnover_t) * 1e6 for readable scaling
    returns = df["close"].pct_change().abs().iloc[1:]
    valid_turn = turnover_series.iloc[1:].replace(0, np.nan)
    amihud_series = (returns / valid_turn).replace([np.inf, -np.inf], np.nan).dropna()
    amihud_proxy = round(float(amihud_series.mean() * 1_000_000.0), 6) if len(amihud_series) > 0 else None

    # Liquidity trend: recent half vs prior half average volume
    mid = len(df) // 2
    prior_avg = float(df["volume"].iloc[:mid].mean()) if mid > 0 else 0.0
    recent_avg = float(df["volume"].iloc[mid:].mean())
    liquidity_trend_pct = (
        round(((recent_avg - prior_avg) / prior_avg) * 100.0, 2) if prior_avg > 0 else None
    )

    bid_ask_spread_bps: Optional[float] = None
    if bid_prices is not None and ask_prices is not None and len(bid_prices) == len(ask_prices) and len(bid_prices) > 0:
        bids = np.asarray(bid_prices, dtype="float64")
        asks = np.asarray(ask_prices, dtype="float64")
        valid = (bids > 0) & (asks >= bids)
        if np.any(valid):
            mid_px = (bids[valid] + asks[valid]) / 2.0
            spreads = ((asks[valid] - bids[valid]) / mid_px) * 10_000.0
            bid_ask_spread_bps = round(float(np.mean(spreads)), 2)
    else:
        warnings.append(
            "Bid-ask quote data not supplied by provider; order-book spread omitted rather than estimated."
        )

    return {
        "average_daily_volume": round(avg_daily_volume, 2),
        "latest_volume": round(latest_volume, 2),
        "average_daily_turnover": round(avg_daily_turnover, 2),
        "latest_turnover": round(latest_turnover, 2),
        "bid_ask_spread_bps": bid_ask_spread_bps,
        "amihud_illiquidity_per_million": amihud_proxy,
        "liquidity_trend_percent": liquidity_trend_pct,
        "observations": len(df),
        "warnings": warnings,
    }
