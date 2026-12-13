"""Yahoo Finance public chart API provider for Indian (NSE/BSE) & international markets."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

import httpx

from app.services.market_data.base import MarketDataError, MarketDataProvider
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields

YAHOO_INDEX_MAP: Dict[str, Tuple[str, str, str, str]] = {
    # canonical_key -> (yahoo_ticker, display_name, exchange, region)
    "NIFTY50": ("^NSEI", "NIFTY 50", "NSE", "IN"),
    "NIFTY 50": ("^NSEI", "NIFTY 50", "NSE", "IN"),
    "SENSEX": ("^BSESN", "SENSEX", "BSE", "IN"),
    "BANKNIFTY": ("^NSEBANK", "BANK NIFTY", "NSE", "IN"),
    "BANK NIFTY": ("^NSEBANK", "BANK NIFTY", "NSE", "IN"),
    "SP500": ("^GSPC", "S&P 500", "SNP", "US"),
    "S&P 500": ("^GSPC", "S&P 500", "SNP", "US"),
    "NASDAQ": ("^IXIC", "NASDAQ", "NASDAQ", "US"),
    "VIX": ("^VIX", "VIX", "CBOE", "US"),
    "INDIAVIX": ("^INDIAVIX", "INDIA VIX", "NSE", "IN"),
    "STOXX50": ("^STOXX50E", "EURO STOXX 50", "EUR", "EU"),
    "USDINR": ("INR=X", "USD / INR", "FX", "GLOBAL"),
}

SUPPORTED_EQUITIES: List[Dict[str, str]] = [
    {"symbol": "INFY", "name": "Infosys Ltd", "exchange": "NSE", "sector": "Information Technology", "country": "India", "currency": "INR"},
    {"symbol": "RELIANCE", "name": "Reliance Industries Ltd", "exchange": "NSE", "sector": "Energy & Conglomerates", "country": "India", "currency": "INR"},
    {"symbol": "HDFCBANK", "name": "HDFC Bank Ltd", "exchange": "NSE", "sector": "Banking & Financials", "country": "India", "currency": "INR"},
    {"symbol": "TCS", "name": "Tata Consultancy Services", "exchange": "NSE", "sector": "Information Technology", "country": "India", "currency": "INR"},
    {"symbol": "TATAMOTORS", "name": "Tata Motors Ltd", "exchange": "NSE", "sector": "Automobiles", "country": "India", "currency": "INR"},
    {"symbol": "NVDA", "name": "NVIDIA Corp", "exchange": "NASDAQ", "sector": "Semiconductors", "country": "United States", "currency": "USD"},
    {"symbol": "AAPL", "name": "Apple Inc", "exchange": "NASDAQ", "sector": "Technology", "country": "United States", "currency": "USD"},
    {"symbol": "MSFT", "name": "Microsoft Corp", "exchange": "NASDAQ", "sector": "Technology", "country": "United States", "currency": "USD"},
]

PERIOD_TO_YAHOO: Dict[str, Tuple[str, str]] = {
    "1D": ("1d", "5m"),
    "5D": ("5d", "15m"),
    "1W": ("5d", "15m"),
    "1M": ("1mo", "1d"),
    "3M": ("3mo", "1d"),
    "6M": ("6mo", "1d"),
    "1Y": ("1y", "1d"),
    "3Y": ("3y", "1wk"),
    "5Y": ("5y", "1wk"),
    "ALL": ("max", "1mo"),
}


def resolve_yahoo_ticker(symbol: str, exchange: str = "NSE") -> Tuple[str, str, str]:
    clean = symbol.strip().upper()
    if clean in YAHOO_INDEX_MAP:
        yt, disp, exch, _ = YAHOO_INDEX_MAP[clean]
        return yt, disp, exch
    if clean.startswith("^") or clean.endswith(".NS") or clean.endswith(".BO") or clean.endswith("=X"):
        return clean, clean, exchange.upper()
    exch_u = exchange.strip().upper()
    if exch_u == "NSE":
        return f"{clean}.NS", clean, "NSE"
    if exch_u == "BSE":
        return f"{clean}.BO", clean, "BSE"
    return clean, clean, exch_u or "US"


class YahooFinanceProvider(MarketDataProvider):
    """Live/delayed quote & historical OHLCV adapter using Yahoo Finance public v8 chart endpoint."""

    provider_key = "yahoo_finance"
    provider_name = "Yahoo Finance (Delayed / Exchange Feed)"

    def __init__(self, timeout_seconds: float = 8.0) -> None:
        self.timeout_seconds = timeout_seconds
        self._headers = {"User-Agent": "Mozilla/5.0 RiskVisionAI/1.0"}

    def _fetch_chart_json(self, yahoo_symbol: str, range_str: str, interval: str) -> Dict[str, Any]:
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{yahoo_symbol}"
        try:
            resp = httpx.get(
                url,
                params={"range": range_str, "interval": interval},
                headers=self._headers,
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "Upstream rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            data = resp.json()
        except MarketDataError:
            raise
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, f"HTTP failure fetching {yahoo_symbol}: {exc}") from exc
        except ValueError as exc:
            raise MarketDataError(self.provider_key, f"Invalid JSON from provider for {yahoo_symbol}") from exc

        results = (data.get("chart") or {}).get("result") or []
        if not results:
            err = (data.get("chart") or {}).get("error") or {}
            raise MarketDataError(self.provider_key, err.get("description") or f"No chart data for {yahoo_symbol}")
        return results[0]

    def get_quote(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        yt, disp, resolved_exch = resolve_yahoo_ticker(symbol, exchange)
        result = self._fetch_chart_json(yt, "5d", "1d")
        meta = result.get("meta") or {}
        closes = [
            round(float(c), 2)
            for c in (((result.get("indicators") or {}).get("quote") or [{}])[0].get("close") or [])
            if c is not None and c > 0
        ]
        price = meta.get("regularMarketPrice") or (closes[-1] if closes else None)
        prev_close = meta.get("chartPreviousClose") or meta.get("previousClose")
        if prev_close is None and len(closes) >= 2:
            prev_close = closes[-2]
        mkt_time = meta.get("regularMarketTime")
        ts_iso = (
            datetime.fromtimestamp(int(mkt_time), tz=timezone.utc).isoformat()
            if mkt_time
            else datetime.now(timezone.utc).isoformat()
        )
        market_state = str(meta.get("marketState") or "UNKNOWN").upper()
        readable_status = {
            "REGULAR": "Market Open",
            "CLOSED": "Market Closed",
            "PRE": "Pre-Market",
            "PREPRE": "Pre-Market",
            "POST": "After-Hours",
            "POSTPOST": "Closed",
        }.get(market_state, market_state.title())
        delay_sec = int(meta.get("exchangeDataDelayedBy") or 0)
        classification = "delayed" if delay_sec > 0 or market_state != "REGULAR" else "real-time"

        return validate_quote_fields(
            symbol=symbol.strip().upper(),
            display_name=disp,
            exchange=str(meta.get("exchangeName") or resolved_exch),
            currency=str(meta.get("currency") or ("INR" if resolved_exch in ("NSE", "BSE") else "USD")),
            price=float(price) if price is not None else None,
            previous_close=float(prev_close) if prev_close is not None else None,
            timestamp=ts_iso,
            source=self.provider_name,
            classification=classification,
            market_status=readable_status,
            timezone_name=str(meta.get("exchangeTimezoneName") or "UTC"),
            sparkline=closes[-7:],
        )

    def get_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> Dict[str, Any]:
        yt, disp, resolved_exch = resolve_yahoo_ticker(symbol, exchange)
        range_str, interval = PERIOD_TO_YAHOO.get(period.upper(), ("3mo", "1d"))
        result = self._fetch_chart_json(yt, range_str, interval)
        meta = result.get("meta") or {}
        timestamps = result.get("timestamp") or []
        quote_block = ((result.get("indicators") or {}).get("quote") or [{}])[0]
        opens = quote_block.get("open") or []
        highs = quote_block.get("high") or []
        lows = quote_block.get("low") or []
        closes = quote_block.get("close") or []
        volumes = quote_block.get("volume") or []

        is_intraday = interval in ("5m", "15m", "1h")
        raw_bars: List[Dict[str, Any]] = []
        for idx, ts in enumerate(timestamps):
            dt = datetime.fromtimestamp(int(ts), tz=timezone.utc)
            ts_str = dt.isoformat() if is_intraday else dt.date().isoformat()
            raw_bars.append(
                {
                    "timestamp": ts_str,
                    "open": opens[idx] if idx < len(opens) else None,
                    "high": highs[idx] if idx < len(highs) else None,
                    "low": lows[idx] if idx < len(lows) else None,
                    "close": closes[idx] if idx < len(closes) else None,
                    "volume": volumes[idx] if idx < len(volumes) else 0,
                }
            )

        currency = str(meta.get("currency") or ("INR" if resolved_exch in ("NSE", "BSE") else "USD"))
        exch_name = str(meta.get("exchangeName") or resolved_exch)
        bars, warnings = validate_ohlcv_bars(
            raw_bars, symbol=symbol.strip().upper(), exchange=exch_name, currency=currency
        )
        if not bars:
            raise MarketDataError(self.provider_key, f"No valid OHLCV bars returned for {symbol}")

        delay_sec = int(meta.get("exchangeDataDelayedBy") or 0)
        classification = "delayed" if delay_sec > 0 or not is_intraday else "intraday-delayed"
        return {
            "symbol": symbol.strip().upper(),
            "display_name": disp,
            "exchange": exch_name,
            "currency": currency,
            "timezone": str(meta.get("exchangeTimezoneName") or "UTC"),
            "period": period.upper(),
            "interval": interval,
            "source": self.provider_name,
            "provider_key": self.provider_key,
            "classification": classification,
            "is_delayed": True,
            "last_updated_at": datetime.now(timezone.utc).isoformat(),
            "bars": bars,
            "warnings": warnings,
        }

    def get_market_indices(self) -> List[Dict[str, Any]]:
        targets = [
            ("NIFTY50", "NSE", "IN"),
            ("SENSEX", "BSE", "IN"),
            ("BANKNIFTY", "NSE", "IN"),
            ("SP500", "SNP", "US"),
            ("NASDAQ", "NASDAQ", "US"),
            ("VIX", "CBOE", "US"),
        ]
        results: List[Dict[str, Any]] = []
        for sym, exch, region in targets:
            try:
                q = self.get_quote(sym, exch)
                q["region"] = region
                results.append(q)
            except MarketDataError as exc:
                results.append(
                    {
                        "symbol": sym,
                        "display_name": YAHOO_INDEX_MAP[sym][1],
                        "exchange": exch,
                        "region": region,
                        "currency": "INR" if region == "IN" else "USD",
                        "price": None,
                        "previous_close": None,
                        "change": None,
                        "change_percent": None,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "source": self.provider_name,
                        "classification": "unavailable",
                        "market_status": "Unavailable",
                        "timezone": "UTC",
                        "sparkline": [],
                        "available": False,
                        "status_message": "Live market data unavailable",
                        "error_detail": str(exc),
                    }
                )
        return results

    def get_intraday_data(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        return self.get_historical_prices(symbol=symbol, exchange=exchange, period="1D")

    def get_company_information(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        sym_u = symbol.strip().upper()
        for row in SUPPORTED_EQUITIES:
            if row["symbol"] == sym_u:
                return dict(row)
        return {
            "symbol": sym_u,
            "name": sym_u,
            "exchange": exchange.upper(),
            "sector": "Unknown",
            "country": "India" if exchange.upper() in ("NSE", "BSE") else "Global",
            "currency": "INR" if exchange.upper() in ("NSE", "BSE") else "USD",
        }

    def get_supported_symbols(self) -> List[Dict[str, Any]]:
        indices = [
            {"symbol": k, "name": v[1], "exchange": v[2], "region": v[3], "asset_type": "index"}
            for k, v in YAHOO_INDEX_MAP.items()
            if " " not in k
        ]
        equities = [{**e, "asset_type": "equity"} for e in SUPPORTED_EQUITIES]
        return indices + equities
