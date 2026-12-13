"""Independent real-time/RSS and NewsAPI retrieval service (zero dependency on OpenAI)."""

from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Dict, List, Optional
import xml.etree.ElementTree as ET

import httpx

from app.core.config import Settings
from app.integrations.base import ProviderMetadata
from app.integrations.normalizer import deduplicate_records, normalize_news_article
from app.integrations.providers import ConfigurableNewsProvider
from app.services.market_data.cache_service import market_cache

RSS_FEEDS = [
    ("BBC Business", "https://feeds.bbci.co.uk/news/business/rss.xml", "economy"),
    ("BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml", "geopolitics"),
]

COUNTRY_KEYWORDS = {
    "India": ("india", "mumbai", "delhi", "rbi", "rupee", "nifty", "sensex", "infosys", "reliance", "tata"),
    "United States": ("u.s.", "us ", "usa", "washington", "federal reserve", "wall street", "nasdaq", "tariff", "nvidia"),
    "China": ("china", "beijing", "taiwan", "yuan"),
    "Europe": ("europe", "eu ", "ecb", "germany", "france", "uk ", "britain", "london"),
    "Red Sea / MENA": ("red sea", "middle east", "iran", "israel", "gaza", "suez", "oil tanker", "saudi"),
}

TICKER_KEYWORDS = {
    "INFY": ("infosys", "infy", "it services"),
    "TCS": ("tcs", "tata consultancy"),
    "RELIANCE": ("reliance", "oil", "refining", "petrochem"),
    "HDFCBANK": ("hdfc", "indian bank", "rbi"),
    "TATAMOTORS": ("tata motors", "ev ", "automotive"),
    "NVDA": ("nvidia", "semiconductor", "gpu", "ai chip"),
    "AAPL": ("apple", "iphone"),
}


def _infer_country(text: str) -> str:
    low = text.lower()
    for country, kws in COUNTRY_KEYWORDS.items():
        if any(k in low for k in kws):
            return country
    return "Global"


def _infer_symbols(text: str) -> List[str]:
    low = text.lower()
    return [sym for sym, kws in TICKER_KEYWORDS.items() if any(k in low for k in kws)]


def _infer_category(text: str, default_cat: str) -> str:
    low = text.lower()
    if any(w in low for w in ("climate", "flood", "wildfire", "cyclone", "drought", "emissions", "carbon")):
        return "climate"
    if any(w in low for w in ("sanction", "war", "missile", "shipping", "border", "conflict", "red sea", "nato")):
        return "geopolitics"
    if any(w in low for w in ("election", "parliament", "government", "minister", "tariff", "regulation", "tax")):
        return "politics"
    if any(w in low for w in ("ai ", "chip", "software", "tech", "semiconductor", "cloud")):
        return "technology"
    if any(w in low for w in ("rate", "inflation", "gdp", "central bank", "fed", "rbi", "recession")):
        return "economy"
    return default_cat


def _infer_sentiment(text: str) -> str:
    low = text.lower()
    neg = sum(1 for w in ("fall", "drop", "crisis", "war", "sanction", "loss", "cut", "delay", "warn", "slump") if w in low)
    pos = sum(1 for w in ("surge", "rise", "growth", "deal", "gain", "rally", "profit", "record", "boost") if w in low)
    if neg > 0 and pos > 0:
        return "mixed"
    if neg > pos:
        return "negative"
    if pos > neg:
        return "positive"
    return "neutral"


def _parse_rss_feed(source_name: str, url: str, default_cat: str, timeout_seconds: float = 6.0) -> List[Dict[str, Any]]:
    resp = httpx.get(url, headers={"User-Agent": "Mozilla/5.0 RiskVisionAI/1.0"}, timeout=timeout_seconds)
    resp.raise_for_status()
    root = ET.fromstring(resp.text)
    items: List[Dict[str, Any]] = []
    for item in root.findall("./channel/item")[:15]:
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        desc = (item.findtext("description") or "").strip()
        pub_raw = (item.findtext("pubDate") or "").strip()
        if not title or not link:
            continue
        try:
            pub_iso = parsedate_to_datetime(pub_raw).astimezone(timezone.utc).isoformat()
        except Exception:
            pub_iso = datetime.now(timezone.utc).isoformat()
        combined = f"{title} {desc}"
        low = combined.lower()
        quality = (
            "unverified"
            if any(w in low for w in ("alleged", "unconfirmed", "claims", "rumour", "rumor"))
            else "verified"
        )
        items.append(
            {
                "title": title,
                "summary": desc,
                "category": _infer_category(combined, default_cat),
                "publisher": source_name,
                "source_url": link,
                "country": _infer_country(combined),
                "related_symbols": _infer_symbols(combined),
                "sentiment": _infer_sentiment(combined),
                "data_quality_status": quality,
                "published_at": pub_iso,
            }
        )
    return items


def fetch_real_news_articles(
    settings: Settings,
    query: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 25,
) -> Dict[str, Any]:
    """Fetch real articles from NewsAPI (if key set) or live RSS feeds without AI dependency."""
    cache_key = f"real_news:{query or ''}:{category or ''}:{limit}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    warnings: List[str] = []
    raw_items: List[Dict[str, Any]] = []
    meta = ProviderMetadata(
        provider_key="rss_live",
        provider_name="BBC Business & World RSS Feeds",
        category="news",
        source_url="https://feeds.bbci.co.uk/news/business/rss.xml",
        is_live=True,
        is_delayed=False,
        data_period="live_rss",
    )

    # Prefer keyed NewsAPI when configured
    if settings.NEWS_API_KEY and settings.NEWS_DATA_PROVIDER == "newsapi":
        provider = ConfigurableNewsProvider(settings)
        meta = provider.metadata
        try:
            raw_items = provider.fetch_articles(query=query, category=category, limit=limit)
        except Exception as exc:
            warnings.append(f"NewsAPI unavailable ({exc}); checking RSS feeds.")

    if not raw_items:
        for src_name, url, def_cat in RSS_FEEDS:
            try:
                raw_items.extend(_parse_rss_feed(src_name, url, def_cat))
            except Exception as exc:
                warnings.append(f"{src_name} RSS unavailable: {exc}")

    if not raw_items and settings.is_mock_enabled:
        provider = ConfigurableNewsProvider(Settings(NEWS_API_KEY=""))
        meta = provider.metadata
        raw_items = provider.fetch_articles(query=query, category=category, limit=limit)
        warnings.append("Using sample fixtures (ENABLE_MOCK_DATA=true).")

    if not raw_items:
        meta = ProviderMetadata(
            provider_key="news_unavailable",
            provider_name="Live News Provider Unavailable",
            category="news",
            is_live=False,
            is_delayed=True,
            data_period="unavailable",
        )

    normalized = [
        n for r in raw_items if (n := normalize_news_article(r, meta)) is not None
    ]
    deduped, dups = deduplicate_records(normalized, lambda r: str(r["source_url"]).lower())
    if dups > 0:
        warnings.append(f"Deduplicated {dups} duplicate article(s).")

    result = {"items": deduped[:limit], "meta": meta, "warnings": warnings}
    if deduped:
        market_cache.set(cache_key, result, ttl_seconds=180.0)
    return result
