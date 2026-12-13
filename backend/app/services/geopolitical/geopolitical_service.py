"""Geo-tagged political & geopolitical event extraction from live news feeds (zero fake events)."""

from typing import Any, Dict, List, Tuple

from app.core.config import Settings
from app.integrations.base import ProviderMetadata
from app.integrations.providers import FixtureGeopoliticalProvider, FixturePoliticalProvider
from app.services.news.news_service import fetch_real_news_articles

COUNTRY_COORDS: Dict[str, Tuple[float, float, str, str]] = {
    "India": (20.5937, 78.9629, "India", "South Asia"),
    "United States": (38.9072, -77.0369, "United States", "North America"),
    "China": (35.8617, 104.1954, "China", "East Asia"),
    "Europe": (50.8503, 4.3517, "Europe / EU", "Europe"),
    "Red Sea / MENA": (20.0, 38.5, "Red Sea Corridor", "MENA"),
    "Global": (25.0, 15.0, "International", "Global"),
}

KEYWORD_GEO_MAP: List[Tuple[Tuple[str, ...], float, float, str, str, str]] = [
    (("ukraine", "russia", "kyiv", "moscow"), 49.0, 31.4, "Ukraine / Eastern Europe", "Eastern Europe", "conflict"),
    (("israel", "gaza", "iran", "lebanon", "syria"), 31.8, 35.2, "Middle East / Levant", "MENA", "conflict"),
    (("red sea", "yemen", "suez", "hormuz"), 19.5, 39.2, "Red Sea / Maritime Corridor", "MENA", "supply_chain_disruption"),
    (("taiwan", "south china sea", "beijing", "china"), 31.2, 121.5, "China / East Asia", "East Asia", "trade_tension"),
    (("india", "new delhi", "mumbai", "rbi"), 28.6139, 77.2090, "India", "South Asia", "government_policy"),
    (("trump", "biden", "congress", "fed", "washington", "u.s.", "us tariff"), 38.9072, -77.0369, "United States", "North America", "trade_and_regulation"),
    (("eu ", "brussels", "ecb", "germany", "france", "uk ", "britain", "starmer"), 51.5074, -0.1278, "Europe / UK", "Europe", "regulatory_policy"),
]


def _resolve_location(text: str, fallback_country: str) -> Tuple[float, float, str, str, str]:
    low = text.lower()
    for kws, lat, lon, loc_name, region, sub_cat in KEYWORD_GEO_MAP:
        if any(k in low for k in kws):
            return lat, lon, loc_name, region, sub_cat
    lat, lon, loc_name, region = COUNTRY_COORDS.get(fallback_country, COUNTRY_COORDS["Global"])
    return lat, lon, loc_name, region, "macro_policy"


def fetch_real_political_and_geo_events(settings: Settings) -> Dict[str, Any]:
    """Derive geo-tagged political & geopolitical events strictly from live retrieved news."""
    news_bundle = fetch_real_news_articles(settings, limit=30)
    articles = news_bundle["items"]
    meta = news_bundle["meta"]
    warnings = list(news_bundle.get("warnings") or [])

    if settings.is_mock_enabled and (not articles or meta.provider_key.startswith("fixture")):
        pol = FixturePoliticalProvider()
        geo = FixtureGeopoliticalProvider()
        items = pol.fetch_political_events() + geo.fetch_geopolitical_events()
        for it in items:
            if "latitude" not in it or it.get("latitude") is None:
                lat, lon, loc, _, _ = _resolve_location(f"{it['title']} {it['country']}", it["country"])
                it["latitude"] = lat
                it["longitude"] = lon
                it["location"] = loc
        return {"items": items, "meta": geo.metadata, "warnings": warnings}

    events: List[Dict[str, Any]] = []
    for art in articles:
        cat = str(art.get("raw_category") or art.get("category") or "")
        if cat not in ("politics", "geopolitics", "regulations", "economy"):
            continue
        ev_type = "geopolitical" if cat == "geopolitics" else "political"
        combined = f"{art['title']} {art.get('summary') or ''}"
        lat, lon, location, region, sub_cat = _resolve_location(combined, str(art.get("country") or "Global"))
        sev = "high" if any(w in combined.lower() for w in ("war", "missile", "sanction", "strike", "crisis")) else "elevated" if art.get("sentiment") == "negative" else "moderate"
        verif = "alleged" if art.get("data_quality_status") == "unverified" else "officially_reported"
        events.append(
            {
                "title": art["title"],
                "summary": art.get("summary") or art["title"],
                "event_type": ev_type,
                "sub_category": sub_cat,
                "country": str(art.get("country") or location),
                "region": region,
                "location": location,
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "severity": sev,
                "verification_status": verif,
                "source_name": art.get("publisher") or "News Feed",
                "source_url": art.get("source_url"),
                "affected_sectors": [art["sector"]] if art.get("sector") else ["Cross-Sector"],
                "related_companies": art.get("related_symbols") or [],
                "evidence_note": f"Retrieved from {art.get('publisher')} ({art.get('published_at', '')[:10]}).",
                "event_timestamp": art.get("published_at"),
            }
        )

    if not events:
        meta = ProviderMetadata(
            provider_key="events_unavailable",
            provider_name=meta.provider_name,
            category="geopolitical",
            is_live=meta.is_live,
            is_delayed=True,
        )

    return {"items": events, "meta": meta, "warnings": warnings}
