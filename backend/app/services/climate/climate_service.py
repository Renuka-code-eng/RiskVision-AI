"""Real environmental & climate risk data adapter (NASA EONET + USGS Seismic GeoJSON)."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

import httpx

from app.core.config import Settings
from app.integrations.base import ProviderMetadata
from app.integrations.providers import FixtureClimateProvider
from app.services.market_data.cache_service import market_cache


def _classify_eonet_category(cat_title: str) -> Tuple[str, str]:
    low = cat_title.lower()
    if "storm" in low or "cyclone" in low:
        return "physical_cyclone", "high"
    if "wildfire" in low or "fire" in low:
        return "physical_wildfire", "elevated"
    if "flood" in low:
        return "physical_flood", "high"
    if "drought" in low:
        return "physical_drought", "elevated"
    if "volcano" in low:
        return "physical_volcano", "elevated"
    return "physical_severe_weather", "moderate"


def _infer_region_from_coords(lat: float, lon: float) -> Tuple[str, str]:
    if 6 <= lat <= 37 and 68 <= lon <= 98:
        return "India", "South Asia"
    if 24 <= lat <= 50 and -125 <= lon <= -66:
        return "United States", "North America"
    if 35 <= lat <= 71 and -11 <= lon <= 40:
        return "Europe", "Europe"
    if 10 <= lat <= 40 and 30 <= lon <= 65:
        return "Middle East", "MENA"
    if 18 <= lat <= 54 and 73 <= lon <= 135:
        return "China / East Asia", "East Asia"
    if -45 <= lat <= 0 and 110 <= lon <= 180:
        return "Australia / Pacific", "Oceania"
    if -56 <= lat <= 14 and -82 <= lon <= -34:
        return "South America", "South America"
    return "Global", "International"


def fetch_real_climate_events(settings: Settings, limit: int = 25) -> Dict[str, Any]:
    cache_key = f"real_climate:{limit}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    warnings: List[str] = []
    events: List[Dict[str, Any]] = []
    meta = ProviderMetadata(
        provider_key="nasa_eonet_usgs",
        provider_name="NASA EONET v3 & USGS Seismic Feed",
        category="climate",
        source_url="https://eonet.gsfc.nasa.gov/api/v3/events",
        is_live=True,
        is_delayed=False,
        data_period="live_alerts",
    )

    try:
        r = httpx.get(
            "https://eonet.gsfc.nasa.gov/api/v3/events",
            params={"limit": 18, "status": "open"},
            headers={"User-Agent": "Mozilla/5.0 RiskVisionAI/1.0"},
            timeout=7.0,
        )
        r.raise_for_status()
        for ev in r.json().get("events") or []:
            geom = (ev.get("geometry") or [{}])[-1]
            coords = geom.get("coordinates") or []
            if len(coords) < 2 or not isinstance(coords[0], (int, float)):
                continue
            lon, lat = float(coords[0]), float(coords[1])
            cat_title = str(((ev.get("categories") or [{}])[0]).get("title") or "Natural Hazard")
            sub_cat, severity = _classify_eonet_category(cat_title)
            country, region = _infer_region_from_coords(lat, lon)
            sources = ev.get("sources") or []
            src_url = str(sources[0].get("url")) if sources and sources[0].get("url") else ev.get("link")
            src_id = str(sources[0].get("id")) if sources and sources[0].get("id") else "NASA EONET"
            events.append(
                {
                    "title": str(ev.get("title") or cat_title),
                    "summary": f"Live active {cat_title.lower()} hazard tracked via NASA Earth Observatory Natural Event Tracker.",
                    "event_type": "climate",
                    "sub_category": sub_cat,
                    "hazard_class": "live_weather_alert",
                    "country": country,
                    "region": region,
                    "location": f"{round(lat, 2)}, {round(lon, 2)}",
                    "latitude": round(lat, 4),
                    "longitude": round(lon, 4),
                    "severity": severity,
                    "verification_status": "officially_reported",
                    "source_name": f"NASA EONET ({src_id})",
                    "source_url": src_url,
                    "affected_sectors": ["Logistics", "Insurance", "Energy & Agriculture"],
                    "related_companies": [],
                    "evidence_note": f"Live Earth observation coordinates ({round(lat, 2)}°, {round(lon, 2)}°).",
                    "event_timestamp": str(geom.get("date") or datetime.now(timezone.utc).isoformat()),
                }
            )
    except Exception as exc:
        warnings.append(f"NASA EONET unavailable: {exc}")

    try:
        r2 = httpx.get(
            "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson",
            headers={"User-Agent": "Mozilla/5.0 RiskVisionAI/1.0"},
            timeout=7.0,
        )
        r2.raise_for_status()
        for feat in (r2.json().get("features") or [])[:10]:
            props = feat.get("properties") or {}
            coords = (feat.get("geometry") or {}).get("coordinates") or []
            if len(coords) < 2:
                continue
            lon, lat = float(coords[0]), float(coords[1])
            mag = float(props.get("mag") or 4.5)
            country, region = _infer_region_from_coords(lat, lon)
            sev = "critical" if mag >= 6.5 else "high" if mag >= 5.5 else "moderate"
            ts_ms = props.get("time")
            ev_ts = (
                datetime.fromtimestamp(int(ts_ms) / 1000.0, tz=timezone.utc).isoformat()
                if ts_ms
                else datetime.now(timezone.utc).isoformat()
            )
            place = str(props.get("place") or region)
            events.append(
                {
                    "title": f"M{mag:.1f} Seismic Event — {place}",
                    "summary": f"USGS verified M{mag:.1f} earthquake reported near {place}.",
                    "event_type": "climate",
                    "sub_category": "physical_seismic_hazard",
                    "hazard_class": "live_weather_alert",
                    "country": country,
                    "region": region,
                    "location": place,
                    "latitude": round(lat, 4),
                    "longitude": round(lon, 4),
                    "severity": sev,
                    "verification_status": "confirmed",
                    "source_name": "USGS Earthquake Hazards Program",
                    "source_url": str(props.get("url") or "https://earthquake.usgs.gov"),
                    "affected_sectors": ["Infrastructure", "Ports & Supply Chain"],
                    "related_companies": [],
                    "evidence_note": f"Measured magnitude M{mag:.1f} at ({round(lat, 2)}°, {round(lon, 2)}°).",
                    "event_timestamp": ev_ts,
                }
            )
    except Exception as exc:
        warnings.append(f"USGS Seismic feed unavailable: {exc}")

    if not events and settings.is_mock_enabled:
        fix = FixtureClimateProvider()
        meta = fix.metadata
        events = fix.fetch_climate_events(limit=limit)
        warnings.append("Using sample climate fixtures (ENABLE_MOCK_DATA=true).")

    res = {"items": events[:limit], "meta": meta, "warnings": warnings}
    if events:
        market_cache.set(cache_key, res, ttl_seconds=300.0)
    return res
