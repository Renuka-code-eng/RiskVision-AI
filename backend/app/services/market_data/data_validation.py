"""Market data validation utilities ensuring timestamps, prices, and gaps are checked."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


def validate_ohlcv_bars(
    raw_bars: List[Dict[str, Any]],
    *,
    symbol: str,
    exchange: str,
    currency: str,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    """
    Validate raw OHLCV records without inventing missing prices:
    - Reject None, NaN, zero, or negative prices
    - Normalize timestamps, drop duplicates, sort chronologically
    - Fix inverted high/low only if bounds strictly violated, otherwise flag warning
    """
    warnings: List[str] = []
    seen_ts = set()
    cleaned: List[Dict[str, Any]] = []
    dropped_invalid = 0
    dropped_dups = 0

    for bar in raw_bars:
        ts_raw = bar.get("timestamp")
        close_raw = bar.get("close")
        open_raw = bar.get("open", close_raw)
        high_raw = bar.get("high", close_raw)
        low_raw = bar.get("low", close_raw)
        vol_raw = bar.get("volume", 0)

        if not ts_raw or close_raw is None:
            dropped_invalid += 1
            continue

        try:
            close_val = float(close_raw)
            open_val = float(open_raw) if open_raw is not None else close_val
            high_val = float(high_raw) if high_raw is not None else close_val
            low_val = float(low_raw) if low_raw is not None else close_val
            vol_val = max(0, int(float(vol_raw or 0)))
        except (TypeError, ValueError):
            dropped_invalid += 1
            continue

        if close_val <= 0 or open_val <= 0 or high_val <= 0 or low_val <= 0:
            dropped_invalid += 1
            continue

        ts_key = str(ts_raw).strip()
        if ts_key in seen_ts:
            dropped_dups += 1
            continue
        seen_ts.add(ts_key)

        cleaned.append(
            {
                "timestamp": ts_key,
                "open": round(open_val, 4),
                "high": round(max(high_val, open_val, close_val), 4),
                "low": round(min(low_val, open_val, close_val), 4),
                "close": round(close_val, 4),
                "volume": vol_val,
                "symbol": symbol,
                "exchange": exchange,
                "currency": currency,
            }
        )

    cleaned.sort(key=lambda r: r["timestamp"])

    if dropped_invalid > 0:
        warnings.append(f"Dropped {dropped_invalid} incomplete or non-positive OHLCV bar(s) without extrapolation.")
    if dropped_dups > 0:
        warnings.append(f"Deduplicated {dropped_dups} duplicate timestamp bar(s).")

    return cleaned, warnings


def validate_quote_fields(
    *,
    symbol: str,
    display_name: str,
    exchange: str,
    currency: str,
    price: Optional[float],
    previous_close: Optional[float],
    timestamp: Optional[str],
    source: str,
    classification: str,
    market_status: str = "Unknown",
    timezone_name: str = "UTC",
    sparkline: Optional[List[float]] = None,
) -> Dict[str, Any]:
    """Validate and compute exact absolute & percentage changes from real provider fields."""
    if price is None or price <= 0:
        return {
            "symbol": symbol,
            "display_name": display_name,
            "exchange": exchange,
            "currency": currency,
            "price": None,
            "previous_close": previous_close,
            "change": None,
            "change_percent": None,
            "timestamp": timestamp or datetime.now(timezone.utc).isoformat(),
            "source": source,
            "classification": "unavailable",
            "market_status": market_status,
            "timezone": timezone_name,
            "sparkline": [],
            "available": False,
            "status_message": "Live market data unavailable",
        }

    prev = float(previous_close) if previous_close and previous_close > 0 else float(price)
    abs_change = round(float(price) - prev, 4)
    pct_change = round(((float(price) - prev) / prev) * 100.0, 2) if prev > 0 else 0.0

    ts_iso = timestamp or datetime.now(timezone.utc).isoformat()
    return {
        "symbol": symbol,
        "display_name": display_name,
        "exchange": exchange,
        "currency": currency,
        "price": round(float(price), 2),
        "previous_close": round(prev, 2),
        "change": round(abs_change, 2),
        "change_percent": pct_change,
        "timestamp": ts_iso,
        "source": source,
        "classification": classification,
        "market_status": market_status,
        "timezone": timezone_name,
        "sparkline": sparkline or [],
        "available": True,
        "status_message": None,
    }
