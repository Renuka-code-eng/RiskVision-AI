"""Production market data orchestration service with caching, validation, and strict no-fake-data policy."""

from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from app.calculations import compute_volatility
from app.core.config import Settings
from app.integrations.providers import _generate_fixture_ohlcv
from app.services.market_data.base import MarketDataError
from app.services.market_data.cache_service import market_cache
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields
from app.services.market_data.provider_factory import get_market_data_providers
from app.services.market_data.yahoo_finance import SUPPORTED_EQUITIES, YAHOO_INDEX_MAP

SUPPORTED_EQUITY_EXCHANGES = {e["symbol"]: (e["exchange"], e["name"], e["currency"], e["sector"]) for e in SUPPORTED_EQUITIES}


def _unavailable_quote(symbol: str, display_name: str, exchange: str, region: str, reason: str) -> Dict[str, Any]:
    return {
        "symbol": symbol,
        "display_name": display_name,
        "exchange": exchange,
        "region": region,
        "currency": "INR" if exchange in ("NSE", "BSE") else "USD",
        "price": None,
        "previous_close": None,
        "change": None,
        "change_percent": None,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "source": "Provider Unavailable",
        "classification": "unavailable",
        "market_status": "Unavailable",
        "timezone": "UTC",
        "sparkline": [],
        "available": False,
        "status_message": "Live market data unavailable",
        "error_detail": reason,
    }


def fetch_quote_live(settings: Settings, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
    cache_key = f"quote:{symbol.upper()}:{exchange.upper()}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    last_error = "No live market provider responded"
    for provider in get_market_data_providers(settings):
        try:
            q = provider.get_quote(symbol=symbol, exchange=exchange)
            if q.get("available"):
                market_cache.set(cache_key, q, ttl_seconds=60.0)
                return q
        except MarketDataError as exc:
            last_error = str(exc)

    if settings.is_mock_enabled:
        bars = _generate_fixture_ohlcv(symbol.upper(), 1000.0, days=10)
        q = validate_quote_fields(
            symbol=symbol.upper(),
            display_name=symbol.upper(),
            exchange=exchange.upper(),
            currency="INR" if exchange.upper() in ("NSE", "BSE") else "USD",
            price=bars[-1]["close"],
            previous_close=bars[-2]["close"],
            timestamp=bars[-1]["timestamp"],
            source="Mock Fixture (ENABLE_MOCK_DATA=true)",
            classification="mock",
            market_status="Demo Mode",
            sparkline=[b["close"] for b in bars[-7:]],
        )
        return q

    return _unavailable_quote(symbol.upper(), symbol.upper(), exchange.upper(), "GLOBAL", last_error)


def fetch_historical_live(
    settings: Settings, symbol: str, exchange: str = "NSE", period: str = "3M"
) -> Dict[str, Any]:
    norm_period = period.upper()
    cache_key = f"hist:{symbol.upper()}:{exchange.upper()}:{norm_period}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    last_error = "No live market provider responded"
    for provider in get_market_data_providers(settings):
        try:
            res = provider.get_historical_prices(symbol=symbol, exchange=exchange, period=norm_period)
            if res.get("bars"):
                ttl = 60.0 if norm_period in ("1D", "5D") else 300.0
                market_cache.set(cache_key, res, ttl_seconds=ttl)
                return {**res, "available": True}
        except MarketDataError as exc:
            last_error = str(exc)

    if settings.is_mock_enabled:
        raw_bars = _generate_fixture_ohlcv(symbol.upper(), 1000.0, days=60)
        currency = "INR" if exchange.upper() in ("NSE", "BSE") else "USD"
        bars, warnings = validate_ohlcv_bars(
            raw_bars, symbol=symbol.upper(), exchange=exchange.upper(), currency=currency
        )
        return {
            "symbol": symbol.upper(),
            "display_name": symbol.upper(),
            "exchange": exchange.upper(),
            "currency": currency,
            "timezone": "UTC",
            "period": norm_period,
            "interval": "1d",
            "source": "Mock Fixture (ENABLE_MOCK_DATA=true)",
            "provider_key": "fixture_mock",
            "classification": "mock",
            "is_delayed": True,
            "last_updated_at": datetime.now(timezone.utc).isoformat(),
            "bars": bars,
            "warnings": warnings + ["Mock fixture data enabled for development/testing."],
            "available": True,
        }

    raise MarketDataError("market_data_service", f"Live market data unavailable: {last_error}")


def get_market_overview_data(settings: Settings, region: Optional[str] = None) -> Dict[str, Any]:
    targets = [
        ("NIFTY50", "NSE", "IN", "NIFTY 50"),
        ("SENSEX", "BSE", "IN", "SENSEX"),
        ("BANKNIFTY", "NSE", "IN", "BANK NIFTY"),
        ("SP500", "SNP", "US", "S&P 500"),
        ("NASDAQ", "NASDAQ", "US", "NASDAQ"),
        ("VIX", "CBOE", "US", "VIX"),
    ]
    if region and region.upper() != "ALL":
        targets = [t for t in targets if t[2] == region.upper()]

    indices: List[Dict[str, Any]] = []
    available_count = 0
    for sym, exch, reg, disp in targets:
        q = fetch_quote_live(settings, sym, exch)
        q["display_name"] = disp
        q["region"] = reg
        if q.get("available"):
            available_count += 1
        indices.append(q)

    first_ok = next((i for i in indices if i.get("available")), None)
    return {
        "indices": indices,
        "available_count": available_count,
        "total": len(indices),
        "freshness": {
            "last_updated_at": datetime.now(timezone.utc).isoformat(),
            "provider_name": first_ok["source"] if first_ok else "No live market provider available",
            "provider_key": "yahoo_finance" if first_ok else "unavailable",
            "is_live": bool(first_ok),
            "is_delayed": True,
            "classification": first_ok["classification"] if first_ok else "unavailable",
            "freshness_warning": (
                None if first_ok else "Live market data unavailable — verify network or provider configuration."
            ),
        },
    }


def _calc_horizon_return(bars: List[Dict[str, Any]], cutoff: date) -> Optional[Dict[str, Any]]:
    """Compute exact return from first bar on/after cutoff to latest close without extrapolating."""
    if len(bars) < 2:
        return None
    cutoff_iso = cutoff.isoformat()
    in_range = [b for b in bars if str(b["timestamp"])[:10] >= cutoff_iso]
    # Require the window start bar to actually cover close to the cutoff (not far shorter history)
    if len(in_range) < 2:
        return None
    earliest_date = date.fromisoformat(str(in_range[0]["timestamp"])[:10])
    if (earliest_date - cutoff).days > 45 and cutoff < (date.today() - timedelta(days=60)):
        return None
    start_px = float(in_range[0]["close"])
    end_px = float(in_range[-1]["close"])
    if start_px <= 0:
        return None
    abs_chg = round(end_px - start_px, 2)
    pct_chg = round(((end_px - start_px) / start_px) * 100.0, 2)
    return {
        "available": True,
        "start_date": str(in_range[0]["timestamp"])[:10],
        "end_date": str(in_range[-1]["timestamp"])[:10],
        "start_price": round(start_px, 2),
        "end_price": round(end_px, 2),
        "absolute_change": abs_chg,
        "percentage_change": pct_chg,
    }


def get_historical_fluctuations_and_performance(
    settings: Settings, symbol: str, exchange: str = "NSE", period: str = "3M"
) -> Dict[str, Any]:
    norm_period = period.upper()
    try:
        hist = fetch_historical_live(settings, symbol=symbol, exchange=exchange, period=norm_period)
    except MarketDataError as exc:
        return {
            "available": False,
            "symbol": symbol.upper(),
            "exchange": exchange.upper(),
            "period": norm_period,
            "status_message": "Live market data unavailable",
            "error_detail": str(exc),
            "bars": [],
            "fluctuations": None,
            "performance_summary": {},
        }

    bars = hist["bars"]
    closes = [float(b["close"]) for b in bars]
    highs = [float(b["high"]) for b in bars]
    lows = [float(b["low"]) for b in bars]
    volumes = [int(b.get("volume") or 0) for b in bars]
    timestamps = [str(b["timestamp"]) for b in bars]

    latest_px = closes[-1]
    prev_close = closes[-2] if len(closes) >= 2 else closes[0]
    period_start_px = float(bars[0]["open"])
    abs_change = round(latest_px - period_start_px, 2)
    pct_change = round(((latest_px - period_start_px) / period_start_px) * 100.0, 2) if period_start_px > 0 else 0.0
    session_abs = round(latest_px - prev_close, 2)
    session_pct = round(((latest_px - prev_close) / prev_close) * 100.0, 2) if prev_close > 0 else 0.0

    vol_pct = 0.0
    if len(closes) >= 3:
        vol_info = compute_volatility(prices=closes, timestamps=timestamps)
        vol_pct = round(float(vol_info.get("annualized_volatility_percent") or 0.0), 2)

    fluctuations = {
        "open_price": round(float(bars[-1]["open"]), 2),
        "period_open_price": round(period_start_px, 2),
        "latest_price": round(latest_px, 2),
        "previous_close": round(prev_close, 2),
        "highest_price": round(max(highs), 2),
        "lowest_price": round(min(lows), 2),
        "absolute_change": abs_change,
        "percentage_change": pct_change,
        "session_change": session_abs,
        "session_change_percent": session_pct,
        "average_price": round(sum(closes) / len(closes), 2),
        "total_volume": sum(volumes),
        "latest_volume": volumes[-1],
        "volatility_percent": vol_pct,
        "bar_count": len(bars),
    }

    # Fetch 1Y daily + 5Y weekly (cached) for verified multi-period returns without extrapolation
    perf_summary: Dict[str, Any] = {}
    daily_bars: List[Dict[str, Any]] = []
    weekly_bars: List[Dict[str, Any]] = []
    try:
        daily_bars = fetch_historical_live(settings, symbol=symbol, exchange=exchange, period="1Y")["bars"]
    except MarketDataError:
        daily_bars = bars if norm_period in ("1M", "3M", "6M", "1Y") else []
    try:
        weekly_bars = fetch_historical_live(settings, symbol=symbol, exchange=exchange, period="5Y")["bars"]
    except MarketDataError:
        weekly_bars = []

    today = date.today()
    perf_summary["1D"] = (
        {
            "available": True,
            "start_date": str(daily_bars[-2]["timestamp"])[:10],
            "end_date": str(daily_bars[-1]["timestamp"])[:10],
            "start_price": round(float(daily_bars[-2]["close"]), 2),
            "end_price": round(float(daily_bars[-1]["close"]), 2),
            "absolute_change": round(float(daily_bars[-1]["close"]) - float(daily_bars[-2]["close"]), 2),
            "percentage_change": round(
                ((float(daily_bars[-1]["close"]) - float(daily_bars[-2]["close"])) / float(daily_bars[-2]["close"])) * 100.0,
                2,
            ),
        }
        if len(daily_bars) >= 2 and float(daily_bars[-2]["close"]) > 0
        else {"available": False, "reason": "Insufficient daily sessions"}
    )
    for label, cutoff, src_bars in [
        ("1W", today - timedelta(days=7), daily_bars),
        ("1M", today - timedelta(days=30), daily_bars),
        ("YTD", date(today.year, 1, 1), daily_bars),
        ("1Y", today - timedelta(days=365), daily_bars),
        ("3Y", today - timedelta(days=365 * 3), weekly_bars),
        ("5Y", today - timedelta(days=365 * 5), weekly_bars),
    ]:
        calc_h = _calc_horizon_return(src_bars, cutoff)
        perf_summary[label] = calc_h if calc_h else {"available": False, "reason": f"Insufficient {label} history from provider"}

    return {
        "available": True,
        "symbol": hist["symbol"],
        "display_name": hist["display_name"],
        "exchange": hist["exchange"],
        "currency": hist["currency"],
        "timezone": hist["timezone"],
        "period": norm_period,
        "interval": hist["interval"],
        "source": hist["source"],
        "classification": hist["classification"],
        "is_delayed": hist["is_delayed"],
        "last_updated_at": hist["last_updated_at"],
        "bars": bars,
        "fluctuations": fluctuations,
        "performance_summary": perf_summary,
        "warnings": hist.get("warnings", []),
    }


def get_dashboard_market_summary(settings: Settings, chart_period: str = "6M") -> Dict[str, Any]:
    overview = get_market_overview_data(settings)
    movers: List[Dict[str, Any]] = []
    for eq in SUPPORTED_EQUITIES[:6]:
        q = fetch_quote_live(settings, eq["symbol"], eq["exchange"])
        q["sector"] = eq["sector"]
        q["name"] = eq["name"]
        movers.append(q)

    chart_series: List[Dict[str, Any]] = []
    try:
        nifty_hist = fetch_historical_live(settings, "NIFTY50", "NSE", chart_period)
        sp_hist = fetch_historical_live(settings, "SP500", "SNP", chart_period)
        sp_map = {str(b["timestamp"])[:16]: float(b["close"]) for b in sp_hist["bars"]}
        last_sp = sp_hist["bars"][0]["close"] if sp_hist["bars"] else None
        for b in nifty_hist["bars"]:
            ts_key = str(b["timestamp"])[:16]
            if ts_key in sp_map:
                last_sp = sp_map[ts_key]
            chart_series.append(
                {
                    "label": str(b["timestamp"])[:10],
                    "nifty": float(b["close"]),
                    "sp500": float(last_sp) if last_sp is not None else None,
                }
            )
    except MarketDataError:
        chart_series = []

    return {
        "benchmarks": overview["indices"],
        "movers": movers,
        "benchmark_series": chart_series,
        "chart_period": chart_period.upper(),
        "freshness": overview["freshness"],
    }


def get_supported_market_symbols(settings: Settings) -> List[Dict[str, Any]]:
    providers = get_market_data_providers(settings)
    return providers[0].get_supported_symbols()
