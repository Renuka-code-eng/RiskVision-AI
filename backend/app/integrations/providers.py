"""Concrete replaceable providers: live HTTP adapters (when keys configured) + labeled fixtures."""

import math
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import Settings
from app.integrations.base import (
    ClimateDataProvider,
    CountryRiskProvider,
    EconomicDataProvider,
    GeopoliticalEventProvider,
    MarketDataProvider,
    NewsDataProvider,
    PoliticalEventProvider,
    ProviderError,
    ProviderMetadata,
)


def _generate_fixture_ohlcv(symbol: str, base_price: float, days: int = 60) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    start = datetime(2026, 10, 1, tzinfo=timezone.utc)
    seed_shift = sum(ord(ch) for ch in symbol) % 7
    current = base_price * 0.91
    for i in range(days):
        dt = start + timedelta(days=i)
        drift = 0.0014 + 0.012 * math.sin((i + seed_shift) * 0.42)
        open_px = round(current, 2)
        close_px = round(max(1.0, open_px * (1.0 + drift)), 2)
        high_px = round(max(open_px, close_px) * 1.011, 2)
        low_px = round(min(open_px, close_px) * 0.989, 2)
        current = close_px
        rows.append(
            {
                "timestamp": dt.date().isoformat(),
                "open": open_px,
                "high": high_px,
                "low": low_px,
                "close": close_px,
                "volume": int(1_800_000 + abs(math.cos(i + seed_shift)) * 2_400_000),
            }
        )
    return rows


class ConfigurableMarketDataProvider(MarketDataProvider):
    """Uses Alpha Vantage when MARKET_DATA_API_KEY is configured; falls back to labeled fixtures."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._has_key = bool(settings.MARKET_DATA_API_KEY)

    @property
    def metadata(self) -> ProviderMetadata:
        if self._has_key:
            return ProviderMetadata(
                provider_key="alpha_vantage",
                provider_name="Alpha Vantage Market Data",
                category="market_data",
                pricing_tier="freemium",
                source_url="https://www.alphavantage.co",
                is_live=True,
                is_delayed=True,
                data_period="daily_eod",
            )
        return ProviderMetadata(
            provider_key="fixture_market",
            provider_name="RiskVision Sample Market Fixtures (Delayed/Demo)",
            category="market_data",
            pricing_tier="free",
            is_live=False,
            is_delayed=True,
            data_period="60d_sample",
            attribution_text="Sample demonstration market series — configure MARKET_DATA_API_KEY for live feeds.",
        )

    def is_configured(self) -> bool:
        return self._has_key

    def fetch_historical_prices(
        self, symbol: str, exchange: str = "NSE", period: str = "3M"
    ) -> List[Dict[str, Any]]:
        if self._has_key and self.settings.MARKET_DATA_PROVIDER == "alpha_vantage":
            query_symbol = f"{symbol}.BSE" if exchange.upper() == "BSE" else symbol
            try:
                resp = httpx.get(
                    "https://www.alphavantage.co/query",
                    params={
                        "function": "TIME_SERIES_DAILY",
                        "symbol": query_symbol,
                        "apikey": self.settings.MARKET_DATA_API_KEY,
                    },
                    timeout=8.0,
                )
                if resp.status_code == 429:
                    raise ProviderError("alpha_vantage", "Rate limit exceeded", is_rate_limit=True)
                resp.raise_for_status()
                payload = resp.json()
                ts = payload.get("Time Series (Daily)")
                if isinstance(ts, dict) and ts:
                    bars = []
                    for date_str, vals in sorted(ts.items())[-60:]:
                        bars.append(
                            {
                                "timestamp": date_str,
                                "open": float(vals["1. open"]),
                                "high": float(vals["2. high"]),
                                "low": float(vals["3. low"]),
                                "close": float(vals["4. close"]),
                                "volume": int(float(vals["5. volume"])),
                            }
                        )
                    return bars
            except ProviderError:
                raise
            except httpx.HTTPError as exc:
                raise ProviderError("alpha_vantage", str(exc)) from exc

        base_map = {
            "INFY": 1894.2,
            "RELIANCE": 1312.8,
            "HDFCBANK": 1742.5,
            "TCS": 4185.6,
            "TATAMOTORS": 814.3,
            "NVDA": 141.85,
            "NIFTY50": 24682.4,
            "SP500": 6042.8,
        }
        base = base_map.get(symbol.upper(), 1000.0)
        return _generate_fixture_ohlcv(symbol.upper(), base, days=60)


class ConfigurableNewsProvider(NewsDataProvider):
    """Uses NewsAPI when NEWS_API_KEY is set; otherwise serves clearly labeled fixture articles."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._has_key = bool(settings.NEWS_API_KEY)

    @property
    def metadata(self) -> ProviderMetadata:
        if self._has_key:
            return ProviderMetadata(
                provider_key="newsapi",
                provider_name="NewsAPI",
                category="news",
                pricing_tier="paid",
                source_url="https://newsapi.org",
                is_live=True,
                is_delayed=True,
                data_period="latest",
            )
        return ProviderMetadata(
            provider_key="fixture_news",
            provider_name="RiskVision Sample News Fixtures (Demo)",
            category="news",
            pricing_tier="free",
            is_live=False,
            is_delayed=True,
            data_period="sample_snapshot",
            attribution_text="Sample news fixtures — configure NEWS_API_KEY for live news ingestion.",
        )

    def is_configured(self) -> bool:
        return self._has_key

    def fetch_articles(
        self, query: Optional[str] = None, category: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        if self._has_key and self.settings.NEWS_DATA_PROVIDER == "newsapi":
            try:
                resp = httpx.get(
                    "https://newsapi.org/v2/everything",
                    params={
                        "q": query or "financial markets OR geopolitical risk",
                        "pageSize": min(limit, 50),
                        "language": "en",
                        "sortBy": "publishedAt",
                    },
                    headers={"X-Api-Key": self.settings.NEWS_API_KEY},
                    timeout=8.0,
                )
                if resp.status_code == 429:
                    raise ProviderError("newsapi", "Rate limit exceeded", is_rate_limit=True)
                resp.raise_for_status()
                raw_articles = resp.json().get("articles") or []
                return [
                    {
                        "title": a.get("title"),
                        "summary": a.get("description"),
                        "content_snippet": a.get("content"),
                        "category": category or "market",
                        "publisher": (a.get("source") or {}).get("name") or "NewsAPI",
                        "author": a.get("author"),
                        "source_url": a.get("url"),
                        "published_at": a.get("publishedAt"),
                        "country": "Global",
                    }
                    for a in raw_articles[:limit]
                ]
            except ProviderError:
                raise
            except httpx.HTTPError as exc:
                raise ProviderError("newsapi", str(exc)) from exc

        fixtures = [
            {
                "title": "RBI Maintains Neutral Policy Stance While Monitoring Food Inflation",
                "summary": "Monetary Policy Committee kept benchmark repo rate unchanged at 6.50% pending CPI trajectory.",
                "category": "economy",
                "publisher": "Reuters Financial (Sample Fixture)",
                "source_url": "https://www.reuters.com/markets/asia/rbi-policy-sample-1",
                "country": "India",
                "sector": "Banking & Financials",
                "related_symbols": ["HDFCBANK", "NIFTY50"],
                "sentiment": "neutral",
                "published_at": "2026-12-05T08:30:00Z",
            },
            {
                "title": "Enterprise Cloud Modernization Deals Lift Tier-1 IT Order Books",
                "summary": "Large-cap IT services reported sequential deal-pipeline expansion across North American BFSI clients.",
                "category": "technology",
                "publisher": "Financial Times (Sample Fixture)",
                "source_url": "https://www.ft.com/content/it-deals-sample-2",
                "country": "India",
                "sector": "Information Technology",
                "related_symbols": ["INFY", "TCS"],
                "sentiment": "positive",
                "published_at": "2026-12-05T07:15:00Z",
            },
            {
                "title": "Maritime Freight Rates Climb 14% Amid Red Sea Corridor Rerouting",
                "summary": "Longer transit routes around southern Africa increase working-capital duration and shipping costs.",
                "category": "geopolitics",
                "publisher": "Bloomberg Markets (Sample Fixture)",
                "source_url": "https://www.bloomberg.com/news/freight-sample-3",
                "country": "Global",
                "sector": "Energy & Conglomerates",
                "related_symbols": ["RELIANCE", "TATAMOTORS"],
                "sentiment": "negative",
                "published_at": "2026-12-04T19:40:00Z",
            },
            {
                "title": "Semiconductor Export Licensing Review Updates Accelerator Thresholds",
                "summary": "Updated export compliance rules tighten compute-density thresholds for select international buyers.",
                "category": "regulations",
                "publisher": "Wall Street Journal (Sample Fixture)",
                "source_url": "https://www.wsj.com/articles/semi-export-sample-4",
                "country": "United States",
                "sector": "Semiconductors",
                "related_symbols": ["NVDA"],
                "sentiment": "negative",
                "published_at": "2026-12-04T16:10:00Z",
            },
            {
                "title": "Coastal Infrastructure Faces Revised Cyclone & Heat-Stress Insurance Pricing",
                "summary": "Actuarial loss models adjust coastal catastrophe risk premiums across South Asian port facilities.",
                "category": "climate",
                "publisher": "S&P Global Insights (Sample Fixture)",
                "source_url": "https://www.spglobal.com/climate-sample-5",
                "country": "India",
                "sector": "Energy & Conglomerates",
                "related_symbols": ["RELIANCE"],
                "sentiment": "mixed",
                "published_at": "2026-12-03T11:20:00Z",
            },
        ]
        return fixtures[:limit]


class FixturePoliticalProvider(PoliticalEventProvider):
    @property
    def metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_key="fixture_political",
            provider_name="RiskVision Political Risk Fixtures (Demo)",
            category="political",
            is_live=False,
            is_delayed=True,
        )

    def is_configured(self) -> bool:
        return False

    def fetch_political_events(
        self, country: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        events = [
            {
                "title": "Union Infrastructure & Clean-Grid Capex Allocation",
                "summary": "Multi-year public capital allocation prioritizes transmission corridors and rail freight.",
                "event_type": "political",
                "sub_category": "government_policy",
                "country": "India",
                "region": "Asia-Pacific",
                "severity": "low",
                "verification_status": "officially_reported",
                "source_name": "Ministry of Finance Release (Sample)",
                "source_url": "https://finmin.nic.in",
                "affected_sectors": ["Infrastructure", "Power", "Capital Goods"],
                "related_companies": ["RELIANCE"],
                "evidence_note": "Official budget allocation document; indirect positive demand driver.",
                "event_timestamp": "2026-12-04T10:00:00Z",
            },
            {
                "title": "Cross-Border Semiconductor & EV Tariff Review",
                "summary": "Trade policy docket evaluating import tariff adjustments and licensing compliance.",
                "event_type": "regulatory",
                "sub_category": "trade_restrictions",
                "country": "United States",
                "region": "North America",
                "severity": "elevated",
                "verification_status": "officially_reported",
                "source_name": "USTR Policy Docket (Sample)",
                "source_url": "https://ustr.gov",
                "affected_sectors": ["Semiconductors", "Automobiles"],
                "related_companies": ["NVDA", "TATAMOTORS"],
                "evidence_note": "Direct tariff exposure documented in manufacturer filings.",
                "event_timestamp": "2026-12-03T15:00:00Z",
            },
        ]
        if country:
            events = [e for e in events if e["country"].lower() == country.lower()]
        return events[:limit]


class FixtureGeopoliticalProvider(GeopoliticalEventProvider):
    @property
    def metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_key="fixture_geopolitical",
            provider_name="RiskVision Geopolitical Fixtures (Demo)",
            category="geopolitical",
            is_live=False,
            is_delayed=True,
        )

    def is_configured(self) -> bool:
        return False

    def fetch_geopolitical_events(
        self, region: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        events = [
            {
                "title": "Red Sea Maritime Freight Corridor Disruption",
                "summary": "Commercial vessels rerouting around the Cape of Good Hope add 10-14 days to Asia-Europe transit.",
                "event_type": "geopolitical",
                "sub_category": "supply_chain_disruption",
                "country": "Red Sea / MENA",
                "region": "MENA",
                "latitude": 20.0,
                "longitude": 38.0,
                "severity": "high",
                "verification_status": "confirmed",
                "source_name": "Maritime Security Advisory (Sample)",
                "source_url": "https://www.imo.org",
                "affected_sectors": ["Logistics", "Energy & Petrochem", "Automobiles"],
                "related_companies": ["RELIANCE", "TATAMOTORS"],
                "evidence_note": "Mapped only to issuers disclosing Europe/Suez shipping exposure.",
                "event_timestamp": "2026-12-04T19:40:00Z",
            }
        ]
        if region:
            events = [e for e in events if e["region"].lower() == region.lower()]
        return events[:limit]


class FixtureClimateProvider(ClimateDataProvider):
    @property
    def metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_key="fixture_climate",
            provider_name="RiskVision Climate Risk Fixtures (Demo)",
            category="climate",
            is_live=False,
            is_delayed=True,
        )

    def is_configured(self) -> bool:
        return False

    def fetch_climate_events(
        self, country: Optional[str] = None, limit: int = 20
    ) -> List[Dict[str, Any]]:
        events = [
            {
                "title": "Coastal Cyclone Preparedness & Port Logistics Alert",
                "summary": "Elevated seasonal cyclone tracking along western & eastern maritime terminals.",
                "event_type": "climate",
                "sub_category": "physical_cyclone",
                "country": "India",
                "region": "Asia-Pacific",
                "location": "Western Coast Port Corridor",
                "severity": "elevated",
                "verification_status": "officially_reported",
                "source_name": "Meteorological Advisory (Sample)",
                "source_url": "https://mausam.imd.gov.in",
                "affected_sectors": ["Ports & Shipping", "Coastal Refining"],
                "related_companies": ["RELIANCE"],
                "evidence_note": "Mapped specifically to coastal Jamnagar/port infrastructure exposure—not generalized to unrelated domestic firms.",
                "event_timestamp": "2026-12-03T11:20:00Z",
            },
            {
                "title": "EU CBAM Carbon Transition Compliance Milestones",
                "summary": "Phased emissions reporting requirements affecting exported steel, aluminum, and petrochemicals.",
                "event_type": "climate",
                "sub_category": "transition_carbon_regulations",
                "country": "Europe",
                "region": "Europe",
                "severity": "moderate",
                "verification_status": "confirmed",
                "source_name": "European Commission (Sample)",
                "source_url": "https://taxation-customs.ec.europa.eu",
                "affected_sectors": ["Metals", "Energy & Petrochem"],
                "related_companies": [],
                "evidence_note": "Applies only to EU-bound carbon-intensive imports.",
                "event_timestamp": "2026-12-02T09:00:00Z",
            },
        ]
        if country:
            events = [e for e in events if e["country"].lower() == country.lower()]
        return events[:limit]


class FixtureEconomicProvider(EconomicDataProvider):
    @property
    def metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_key="fixture_economic",
            provider_name="RiskVision Macro Fixtures (Demo)",
            category="economic",
            is_live=False,
            is_delayed=True,
        )

    def is_configured(self) -> bool:
        return False

    def fetch_indicators(
        self, country: str, indicator_code: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        items = [
            {"indicator_code": "IN_REPO", "name": "RBI Repo Rate", "country": "India", "category": "interest_rate", "value": 6.50, "unit": "%", "observation_date": "2026-12-01"},
            {"indicator_code": "IN_CPI", "name": "India CPI Inflation YoY", "country": "India", "category": "inflation", "value": 5.48, "unit": "%", "observation_date": "2026-11-15"},
            {"indicator_code": "US_FED", "name": "US Fed Funds Target", "country": "United States", "category": "interest_rate", "value": 4.50, "unit": "%", "observation_date": "2026-12-01"},
            {"indicator_code": "US_10Y", "name": "US 10Y Treasury Yield", "country": "United States", "category": "interest_rate", "value": 4.21, "unit": "%", "observation_date": "2026-12-04"},
        ]
        res = [x for x in items if country.lower() in ("all", "global") or x["country"].lower() == country.lower()]
        if indicator_code:
            res = [x for x in res if x["indicator_code"] == indicator_code]
        return res


class FixtureCountryRiskProvider(CountryRiskProvider):
    @property
    def metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_key="fixture_country_risk",
            provider_name="RiskVision Country Risk Fixtures (Demo)",
            category="geopolitical",
            is_live=False,
            is_delayed=True,
        )

    def is_configured(self) -> bool:
        return False

    def fetch_country_risks(self) -> List[Dict[str, Any]]:
        return [
            {"country_code": "IN", "country_name": "India", "region": "Asia-Pacific", "political_risk_score": 34, "geopolitical_risk_score": 41, "climate_risk_score": 58, "economic_risk_score": 29, "composite_risk_score": 40, "risk_level": "moderate"},
            {"country_code": "US", "country_name": "United States", "region": "North America", "political_risk_score": 46, "geopolitical_risk_score": 52, "climate_risk_score": 44, "economic_risk_score": 33, "composite_risk_score": 44, "risk_level": "moderate"},
            {"country_code": "EU", "country_name": "Germany / EU", "region": "Europe", "political_risk_score": 42, "geopolitical_risk_score": 56, "climate_risk_score": 37, "economic_risk_score": 49, "composite_risk_score": 46, "risk_level": "moderate"},
            {"country_code": "CN", "country_name": "China", "region": "Asia-Pacific", "political_risk_score": 64, "geopolitical_risk_score": 74, "climate_risk_score": 54, "economic_risk_score": 58, "composite_risk_score": 63, "risk_level": "elevated"},
            {"country_code": "MENA", "country_name": "Red Sea / MENA", "region": "MENA", "political_risk_score": 72, "geopolitical_risk_score": 86, "climate_risk_score": 61, "economic_risk_score": 64, "composite_risk_score": 78, "risk_level": "high"},
        ]
