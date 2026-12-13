"""Provider factory selecting live financial data providers without silent mock fallbacks."""

from typing import List

from app.core.config import Settings
from app.services.market_data.alpha_vantage import AlphaVantageProvider
from app.services.market_data.base import MarketDataProvider
from app.services.market_data.financial_modeling_prep import FinancialModelingPrepProvider
from app.services.market_data.twelve_data import TwelveDataProvider
from app.services.market_data.yahoo_finance import YahooFinanceProvider


def get_market_data_providers(settings: Settings) -> List[MarketDataProvider]:
    """
    Build ordered list of live market data providers:
    1. Configured keyed provider (Twelve Data, Alpha Vantage, FMP) when API key is provided
    2. Yahoo Finance public chart API for Indian (NSE/BSE) & international indices/equities
    """
    providers: List[MarketDataProvider] = []
    pref = (settings.MARKET_DATA_PROVIDER or "yahoo").strip().lower()

    td_key = settings.TWELVE_DATA_API_KEY or (settings.MARKET_DATA_API_KEY if pref == "twelve_data" else "")
    av_key = settings.ALPHA_VANTAGE_API_KEY or (settings.MARKET_DATA_API_KEY if pref == "alpha_vantage" else "")
    fmp_key = settings.FMP_API_KEY or (settings.MARKET_DATA_API_KEY if pref in ("fmp", "financial_modeling_prep") else "")

    if pref == "twelve_data" and td_key:
        providers.append(TwelveDataProvider(td_key))
    elif pref == "alpha_vantage" and av_key:
        providers.append(AlphaVantageProvider(av_key))
    elif pref in ("fmp", "financial_modeling_prep") and fmp_key:
        providers.append(FinancialModelingPrepProvider(fmp_key))

    # Always include Yahoo Finance public chart adapter as live/delayed provider
    providers.append(YahooFinanceProvider())

    # Append remaining configured keyed fallbacks without duplicating primary
    existing = {type(p) for p in providers}
    if td_key and TwelveDataProvider not in existing:
        providers.append(TwelveDataProvider(td_key))
    if av_key and AlphaVantageProvider not in existing:
        providers.append(AlphaVantageProvider(av_key))
    if fmp_key and FinancialModelingPrepProvider not in existing:
        providers.append(FinancialModelingPrepProvider(fmp_key))

    return providers
