"""Financial Modeling Prep (FMP) REST adapter (used when FMP_API_KEY is configured)."""

from datetime import datetime, timezone
from typing import Any, Dict, List

import httpx

from app.services.market_data.base import MarketDataError, MarketDataProvider
from app.services.market_data.data_validation import validate_ohlcv_bars, validate_quote_fields
from app.services.market_data.yahoo_finance import SUPPORTED_EQUITIES


class FinancialModelingPrepProvider(MarketDataProvider):
    provider_key = "financial_modeling_prep"
    provider_name = "Financial Modeling Prep"

    def __init__(self, api_key: str, timeout_seconds: float = 8.0) -> None:
        if not api_key:
            raise MarketDataError(self.provider_key, "FMP_API_KEY is not configured")
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds

    def _fmp_symbol(self, symbol: str, exchange: str) -> str:
        s = symbol.strip().upper()
        ex = exchange.strip().upper()
        if ex == "NSE":
            return f"{s}.NS"
        if ex == "BSE":
            return f"{s}.BO"
        return s

    def get_quote(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        fs = self._fmp_symbol(symbol, exchange)
        try:
            resp = httpx.get(
                f"https://financialmodelingprep.com/api/v3/quote/{fs}",
                params={"apikey": self.api_key},
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "FMP rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            rows = resp.json()
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, str(exc)) from exc

        if not isinstance(rows, list) or not rows:
            raise MarketDataError(self.provider_key, f"No quote data for {fs}")
        item = rows[0]
        return validate_quote_fields(
            symbol=symbol.strip().upper(),
            display_name=str(item.get("name") or symbol.upper()),
            exchange=str(item.get("exchange") or exchange.upper()),
            currency="INR" if exchange.upper() in ("NSE", "BSE") else "USD",
            price=float(item["price"]) if item.get("price") else None,
            previous_close=float(item["previousClose"]) if item.get("previousClose") else None,
            timestamp=datetime.now(timezone.utc).isoformat(),
            source=self.provider_name,
            classification="delayed",
        )

    def get_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> Dict[str, Any]:
        fs = self._fmp_symbol(symbol, exchange)
        try:
            resp = httpx.get(
                f"https://financialmodelingprep.com/api/v3/historical-price-full/{fs}",
                params={"apikey": self.api_key},
                timeout=self.timeout_seconds,
            )
            if resp.status_code == 429:
                raise MarketDataError(self.provider_key, "Rate limit exceeded", is_rate_limit=True)
            resp.raise_for_status()
            payload = resp.json()
        except httpx.HTTPError as exc:
            raise MarketDataError(self.provider_key, str(exc)) from exc

        hist = payload.get("historical") or []
        if not hist:
            raise MarketDataError(self.provider_key, f"No FMP history for {fs}")

        limit_map = {"1D": 2, "5D": 5, "1M": 22, "3M": 65, "6M": 130, "1Y": 252, "3Y": 756, "5Y": 1260}
        ordered = list(reversed(hist))
        if period.upper() in limit_map:
            ordered = ordered[-limit_map[period.upper()]:]

        raw_bars = [
            {
                "timestamp": r.get("date"),
                "open": r.get("open"),
                "high": r.get("high"),
                "low": r.get("low"),
                "close": r.get("close"),
                "volume": r.get("volume", 0),
            }
            for r in ordered
        ]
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
        raise MarketDataError(self.provider_key, "FMP index basket requires premium tier")

    def get_intraday_data(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        return self.get_historical_prices(symbol=symbol, exchange=exchange, period="1D")

    def get_company_information(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        for row in SUPPORTED_EQUITIES:
            if row["symbol"] == symbol.strip().upper():
                return dict(row)
        return {"symbol": symbol.upper(), "name": symbol.upper(), "exchange": exchange.upper()}

    def get_supported_symbols(self) -> List[Dict[str, Any]]:
        return [{**e, "asset_type": "equity"} for e in SUPPORTED_EQUITIES]
