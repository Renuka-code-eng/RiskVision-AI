"""Provider-independent external data source abstractions and attribution metadata."""

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ProviderError(Exception):
    """Base error for external data provider failures."""

    def __init__(self, provider: str, message: str, is_rate_limit: bool = False) -> None:
        self.provider = provider
        self.is_rate_limit = is_rate_limit
        super().__init__(f"[{provider}] {message}")


class ProviderMetadata(BaseModel):
    """Source attribution, licensing, and freshness metadata stored alongside records."""

    provider_key: str
    provider_name: str
    category: str
    pricing_tier: str = "configurable"
    source_url: Optional[str] = None
    attribution_text: Optional[str] = None
    is_live: bool = False
    is_delayed: bool = True
    data_period: str = "end_of_day"
    retrieved_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class BaseDataProvider(ABC):
    """Common contract for all replaceable external data providers."""

    @property
    @abstractmethod
    def metadata(self) -> ProviderMetadata:
        """Return provider attribution and tier metadata."""

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if required provider credentials/settings are present."""


class MarketDataProvider(BaseDataProvider):
    """Abstract contract for equity quotes and historical OHLCV."""

    @abstractmethod
    def fetch_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> List[Dict[str, Any]]:
        """Fetch historical OHLCV bars with timestamps and source attribution."""


class FundamentalsProvider(BaseDataProvider):
    """Abstract contract for company financial statements and valuation multiples."""

    @abstractmethod
    def fetch_fundamentals(self, symbol: str, exchange: str = "NSE") -> Dict[str, Any]:
        """Fetch normalized company fundamentals."""


class NewsDataProvider(BaseDataProvider):
    """Abstract contract for financial and global news feeds."""

    @abstractmethod
    def fetch_articles(
        self, query: Optional[str] = None, category: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Fetch source-attributed news articles."""


class PoliticalEventProvider(BaseDataProvider):
    """Abstract contract for political, regulatory, and policy developments."""

    @abstractmethod
    def fetch_political_events(
        self, country: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Fetch political & regulatory events."""


class GeopoliticalEventProvider(BaseDataProvider):
    """Abstract contract for cross-border conflicts, sanctions, and trade disruptions."""

    @abstractmethod
    def fetch_geopolitical_events(
        self, region: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Fetch geopolitical risk events."""


class ClimateDataProvider(BaseDataProvider):
    """Abstract contract for physical and transition climate risk feeds."""

    @abstractmethod
    def fetch_climate_events(
        self, country: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Fetch regional climate hazard and transition risk events."""


class EconomicDataProvider(BaseDataProvider):
    """Abstract contract for macroeconomic indicators and central bank data."""

    @abstractmethod
    def fetch_indicators(
        self, country: str, indicator_code: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Fetch macroeconomic series with observation dates and sources."""


class CountryRiskProvider(BaseDataProvider):
    """Abstract contract for country-level political, geopolitical, climate, and macro risk."""

    @abstractmethod
    def fetch_country_risks(self) -> List[Dict[str, Any]]:
        """Fetch country risk assessment profiles."""
