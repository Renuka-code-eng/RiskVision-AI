"""Market data provider architecture, validation, caching, and analytics facade."""

from app.services.market_data.base import MarketDataError, MarketDataProvider
from app.services.market_data.market_data_service import (
    get_dashboard_market_summary,
    get_historical_fluctuations_and_performance,
    get_market_overview_data,
    get_supported_market_symbols,
)

__all__ = [
    "MarketDataError",
    "MarketDataProvider",
    "get_dashboard_market_summary",
    "get_historical_fluctuations_and_performance",
    "get_market_overview_data",
    "get_supported_market_symbols",
]
