"""Twelve Data REST market data adapter (used when TWELVE_DATA_API_KEY is configured)."""

from datetime import datetime, timezone
from typing import Any, Dict, List

import httpx

from app.services.market_data.base import MarketDataError, MarketDataProvider
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields
from app.services.market_data.yahoo_finance import SUPPORTED_EQUITIES


class TwelveDataProvider(MarketDataProvider):
    provider_key = "twelve_data"
    provider_name = "Twelve Data"

    def __init__(self, api_key: str, timeout_seconds: float = 8.0) -> None:
        if not api_key:
            raise MarketDataError(self.provider_key, "TWELVE_DATA_API_KEY is not configured")
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds

    def _format_symbol(self, symbol: str, exchange: str) -> str:
        s = symbol.strip().upper()
        ex = exchange.strip().upper()
        if ex in ("NSE", "BSE"):
            return f"{s}:{ex}"
        return s

    def get_quote(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        try:
            resp = httpx.get(
                "https://api.twelvedata.com/quote",
                params={"symbol": self._format_symbol(symbol, exchange), "apikey": self.api_key},
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "Twelve Data rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            payload = resp.json()
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, str(exc)) from exc

        if payload.get("status") == "error":
            raise MarketDataError(self.provider_key, payload.get("message") or "Twelve Data error")

        price = float(payload["close"]) if payload.get("close") else None
        prev = float(payload["previous_close"]) if payload.get("previous_close") else None
        return validate_quote_fields(
            symbol=symbol.strip().upper(),
            display_name=str(payload.get("name") or symbol.upper()),
            exchange=str(payload.get("exchange") or exchange.upper()),
            currency=str(payload.get("currency") or ("INR" if exchange.upper() in ("NSE", "BSE") else "USD")),
            price=price,
            previous_close=prev,
            timestamp=payload.get("datetime") or datetime.now(timezone.utc).isoformat(),
            source=self.provider_name,
            classification="delayed",
            market_status="Market Open" if payload.get("is_market_open") else "Market Closed",
        )

    def get_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> Dict[str, Any]:
        interval = "15min" if period.upper() in ("1D", "5D") else "1day"
        size_map = {"1D": 40, "5D": 150, "1M": 22, "3M": 65, "6M": 130, "1Y": 252, "3Y": 756, "5Y": 1260, "ALL": 2000}
        try:
            resp = httpx.get(
                "https://api.twelvedata.com/time_series",
                params={
                    "symbol": self._format_symbol(symbol, exchange),
                    "interval": interval,
                    "outputsize": size_map.get(period.upper(), 65),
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

        values = payload.get("values")
        if not isinstance(values, list) or not values:
            raise MarketDataError(self.provider_key, payload.get("message") or "No Twelve Data series returned")

        raw_bars = [
            {
                "timestamp": v.get("datetime"),
                "open": v.get("open"),
                "high": v.get("high"),
                "low": v.get("low"),
                "close": v.get("close"),
                "volume": v.get("volume", 0),
            }
            for v in reversed(values)
        ]
        currency = str((payload.get("meta") or {}).get("currency") or ("INR" if exchange.upper() in ("NSE", "BSE") else "USD"))
        bars, warnings = validate_ohlcv_bars(
            raw_bars, symbol=symbol.strip().upper(), exchange=exchange.upper(), currency=currency
        )
        return {
            "symbol": symbol.strip().upper(),
            "display_name": symbol.strip().upper(),
            "exchange": exchange.upper(),
            "currency": currency,
            "timezone": str((payload.get("meta") or {}).get("exchange_timezone") or "UTC"),
            "period": period.upper(),
            "interval": interval,
            "source": self.provider_name,
            "provider_key": self.provider_key,
            "classification": "delayed",
            "is_delayed": True,
            "last_updated_at": datetime.now(timezone.utc).isoformat(),
            "bars": bars,
            "warnings": warnings,
        }

    def get_market_indices(self) -> List[Dict[str, Any]]:
        raise MarketDataError(self.provider_key, "Index basket routed via Yahoo adapter unless dedicated plan enabled")

    def get_intraday_data(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        return self.get_historical_prices(symbol=symbol, exchange=exchange, period="1D")

    def get_company_information(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        for row in SUPPORTED_EQUITIES:
            if row["symbol"] == symbol.strip().upper():
                return dict(row)
        return {"symbol": symbol.upper(), "name": symbol.upper(), "exchange": exchange.upper()}

    def get_supported_symbols(self) -> List[Dict[str, Any]]:
        return [{**e, "asset_type": "equity"} for e in SUPPORTED_EQUITIES]
