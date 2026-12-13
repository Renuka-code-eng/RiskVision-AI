"""Alpha Vantage REST market data adapter (used when ALPHA_VANTAGE_API_KEY is configured)."""

from datetime import datetime, timezone
from typing import Any, Dict, List

import httpx

from app.services.market_data.base import MarketDataError, MarketDataProvider
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields
from app.services.market_data.yahoo_finance import SUPPORTED_EQUITIES


class AlphaVantageProvider(MarketDataProvider):
    provider_key = "alpha_vantage"
    provider_name = "Alpha Vantage"

    def __init__(self, api_key: str, timeout_seconds: float = 8.0) -> None:
        if not api_key:
            raise MarketDataError(self.provider_key, "ALPHA_VANTAGE_API_KEY is not configured")
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds

    def _query_symbol(self, symbol: str, exchange: str) -> str:
        s = symbol.strip().upper()
        if exchange.upper() == "BSE":
            return f"{s}.BSE"
        if exchange.upper() == "NSE":
            return f"{s}.NS"
        return s

    def get_quote(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        qs = self._query_symbol(symbol, exchange)
        try:
            resp = httpx.get(
                "https://www.alphavantage.co/query",
                params={"function": "GLOBAL_QUOTE", "symbol": qs, "apikey": self.api_key},
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "Alpha Vantage rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            payload = resp.json()
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, str(exc)) from exc

        if "Note" in payload or "Information" in payload:
            raise MarketDataError(self.provider_key, payload.get("Note") or payload.get("Information"), is_rate_limit=True)

        gq = payload.get("Global Quote") or {}
        price = float(gq["05. price"]) if gq.get("05. price") else None
        prev_close = float(gq["08. previous close"]) if gq.get("08. previous close") else None
        return validate_quote_fields(
            symbol=symbol.strip().upper(),
            display_name=symbol.strip().upper(),
            exchange=exchange.upper(),
            currency="INR" if exchange.upper() in ("NSE", "BSE") else "USD",
            price=price,
            previous_close=prev_close,
            timestamp=gq.get("07. latest trading day") or datetime.now(timezone.utc).isoformat(),
            source=self.provider_name,
            classification="delayed",
        )

    def get_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> Dict[str, Any]:
        qs = self._query_symbol(symbol, exchange)
        outputsize = "full" if period.upper() in ("1Y", "3Y", "5Y", "ALL") else "compact"
        try:
            resp = httpx.get(
                "https://www.alphavantage.co/query",
                params={
                    "function": "TIME_SERIES_DAILY",
                    "symbol": qs,
                    "outputsize": outputsize,
                    "apikey": self.api_key,
                },
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "Rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            payload = resp.json()
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, str(exc)) from exc

        ts = payload.get("Time Series (Daily)")
        if not isinstance(ts, dict) or not ts:
            raise MarketDataError(
                self.provider_key,
                payload.get("Note") or payload.get("Error Message") or f"No daily bars for {qs}",
                is_rate_limit="Note" in payload,
            )

        raw_bars = [
            {
                "timestamp": date_str,
                "open": vals.get("1. open"),
                "high": vals.get("2. high"),
                "low": vals.get("3. low"),
                "close": vals.get("4. close"),
                "volume": vals.get("5. volume", 0),
            }
            for date_str, vals in sorted(ts.items())
        ]
        limit_map = {"1D": 2, "5D": 5, "1M": 22, "3M": 65, "6M": 130, "1Y": 252, "3Y": 756, "5Y": 1260}
        if period.upper() in limit_map:
            raw_bars = raw_bars[-limit_map[period.upper()]:]

        currency = "INR" if exchange.upper() in ("NSE", "BSE") else "USD"
        bars, warnings = validate_ohlcv_bars(
            raw_bars, symbol=symbol.strip().upper(), exchange=exchange.upper(), currency=currency
        )
        return {
            "symbol": symbol.strip().upper(),
            "display_name": symbol.strip().upper(),
            "exchange": exchange.upper(),
            "currency": currency,
            "timezone": "UTC",
            "period": period.upper(),
            "interval": "1d",
            "source": self.provider_name,
            "provider_key": self.provider_key,
            "classification": "eod",
            "is_delayed": True,
            "last_updated_at": datetime.now(timezone.utc).isoformat(),
            "bars": bars,
            "warnings": warnings,
        }

    def get_market_indices(self) -> List[Dict[str, Any]]:
        raise MarketDataError(self.provider_key, "Alpha Vantage free tier lacks full NSE/BSE index quotes")

    def get_intraday_data(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        return self.get_historical_prices(symbol=symbol, exchange=exchange, period="1D")

    def get_company_information(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        for row in SUPPORTED_EQUITIES:
            if row["symbol"] == symbol.strip().upper():
                return dict(row)
        return {"symbol": symbol.upper(), "name": symbol.upper(), "exchange": exchange.upper()}

    def get_supported_symbols(self) -> List[Dict[str, Any]]:
        return [{**e, "asset_type": "equity"} for e in SUPPORTED_EQUITIES]
