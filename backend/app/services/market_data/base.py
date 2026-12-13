"""Abstract MarketDataProvider contract and standardized provider error definitions."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


class MarketDataError(Exception):
    """Raised when an upstream market data provider fails or returns invalid data."""

    def __init__(self, provider: str, message: str, *, is_rate_limit: bool = False) -> None:
        self.provider = provider
        self.message = message
        self.is_rate_limit = is_rate_limit
        super().__init__(f"[{provider}] {message}")


@dataclass
class QuoteRecord:
    symbol: str
    display_name: str
    exchange: str
    currency: str
    price: float
    previous_close: float
    change: float
    change_percent: float
    timestamp: str
    source: str
    classification: str  # "real-time" | "delayed" | "eod"
    market_status: str = "Unknown"
    timezone: str = "UTC"
    sparkline: List[float] = field(default_factory=list)
    available: bool = True
    error_message: Optional[str] = None


class MarketDataProvider(ABC):
    """Provider-independent interface for equities, indices, intraday bars, and company profiles."""

    provider_key: str = "base"
    provider_name: str = "Base Market Provider"

    @abstractmethod
    def get_quote(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        """Fetch latest validated market quote for a symbol or index."""

    @abstractmethod
    def get_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> Dict[str, Any]:
        """Fetch historical OHLCV bars for a requested period."""

    @abstractmethod
    def get_market_indices(self) -> List[Dict[str, Any]]:
        """Fetch major Indian and international market indices."""

    @abstractmethod
    def get_intraday_data(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        """Fetch intraday interval price bars where supported by the provider."""

    @abstractmethod
    def get_company_information(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        """Fetch issuer profile & reference metadata."""

    @abstractmethod
    def get_supported_symbols(self) -> List[Dict[str, Any]]:
        """Return supported indices and equity ticker mappings."""
