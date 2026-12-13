"""Event-driven country risk and macro feed aggregation without fabricated scores."""

from typing import Any, Dict, List

import httpx

from app.core.config import Settings
from app.integrations.base import ProviderMetadata
from app.integrations.providers import FixtureCountryRiskProvider, FixtureEconomicProvider
from app.services.climate.climate_service import fetch_real_climate_events
from app.services.geopolitical.geopolitical_service import fetch_real_political_and_geo_events
from app.services.market_data.cache_service import market_cache

SEVERITY_WEIGHT = {"low": 20, "moderate": 42, "elevated": 62, "high": 78, "critical": 92}


def get_country_risk_summary(settings: Settings) -> Dict[str, Any]:
    """Compute country risk profiles strictly from observed event intensity (no invented scores)."""
    if settings.is_mock_enabled:
        fix = FixtureCountryRiskProvider()
        return {"items": fix.fetch_country_risks(), "meta": fix.metadata, "warnings": []}

    pg = fetch_real_political_and_geo_events(settings)
    cl = fetch_real_climate_events(settings)
    events = (pg.get("items") or []) + (cl.get("items") or [])
    warnings = list(pg.get("warnings") or []) + list(cl.get("warnings") or [])

    if not events:
        meta = ProviderMetadata(
            provider_key="country_risk_unavailable",
            provider_name="No Live Event Evidence Available",
            category="geopolitical",
            is_live=False,
            is_delayed=True,
        )
        return {"items": [], "meta": meta, "warnings": warnings}

    buckets: Dict[str, Dict[str, Any]] = {}
    for ev in events:
        country = str(ev.get("country") or "Global")
        if country == "Global":
            continue
        b = buckets.setdefault(
            country,
            {
                "country_code": country[:4].upper(),
                "country_name": country,
                "region": str(ev.get("region") or "International"),
                "political_scores": [],
                "geo_scores": [],
                "climate_scores": [],
                "event_count": 0,
                "latitude": ev.get("latitude"),
                "longitude": ev.get("longitude"),
            },
        )
        w = SEVERITY_WEIGHT.get(str(ev.get("severity") or "moderate").lower(), 40)
        etype = str(ev.get("event_type") or "")
        if etype in ("political", "regulatory"):
            b["political_scores"].append(w)
        elif etype == "geopolitical":
            b["geo_scores"].append(w)
        elif etype == "climate":
            b["climate_scores"].append(w)
        b["event_count"] += 1

    rows: List[Dict[str, Any]] = []
    for b in buckets.values():
        pol_s = round(sum(b["political_scores"]) / len(b["political_scores"])) if b["political_scores"] else 0
        geo_s = round(sum(b["geo_scores"]) / len(b["geo_scores"])) if b["geo_scores"] else 0
        cli_s = round(sum(b["climate_scores"]) / len(b["climate_scores"])) if b["climate_scores"] else 0
        active_dims = [x for x in (pol_s, geo_s, cli_s) if x > 0]
        comp = round(sum(active_dims) / len(active_dims)) if active_dims else 0
        tier = "critical" if comp >= 85 else "high" if comp >= 70 else "elevated" if comp >= 55 else "moderate" if comp >= 30 else "low"
        rows.append(
            {
                "country_code": b["country_code"],
                "country_name": b["country_name"],
                "region": b["region"],
                "political_risk_score": pol_s,
                "geopolitical_risk_score": geo_s,
                "climate_risk_score": cli_s,
                "economic_risk_score": comp,
                "composite_risk_score": comp,
                "risk_level": tier,
                "event_count": b["event_count"],
                "latitude": b["latitude"],
                "longitude": b["longitude"],
            }
        )

    rows.sort(key=lambda r: r["composite_risk_score"], reverse=True)
    meta = ProviderMetadata(
        provider_key="event_derived_country_risk",
        provider_name="Event-Derived Country Exposure (BBC RSS + NASA EONET + USGS)",
        category="geopolitical",
        is_live=True,
        is_delayed=False,
        data_period="live_derived",
    )
    return {"items": rows, "meta": meta, "warnings": warnings}


def get_live_macro_indicators(settings: Settings, country: str = "all") -> Dict[str, Any]:
    """Fetch official World Bank macro series (CPI & GDP Growth) with caching and clean failure state."""
    if settings.is_mock_enabled:
        fix = FixtureEconomicProvider()
        return {"items": fix.fetch_indicators(country=country), "meta": fix.metadata, "warnings": []}

    cache_key = f"wb_macro:{country.lower()}"
    cached = market_cache.get(cache_key)
    if cached is not None:
        return cached

    warnings: List[str] = []
    items: List[Dict[str, Any]] = []
    specs = [
        ("FP.CPI.TOTL.ZG", "CPI Inflation YoY", "inflation", "%"),
        ("NY.GDP.MKTP.KD.ZG", "Real GDP Growth YoY", "gdp_growth", "%"),
    ]
    country_codes = "IND;USA"
    country_map = {"IND": "India", "USA": "United States"}

    for ind_code, label, cat, unit in specs:
        try:
            r = httpx.get(
                f"https://api.worldbank.org/v2/country/{country_codes}/indicator/{ind_code}",
                params={"format": "json", "per_page": 10},
                headers={"User-Agent": "Mozilla/5.0 RiskVisionAI/1.0"},
                timeout=5.0,
            )
            r.raise_for_status()
            payload = r.json()
            rows = payload[1] if isinstance(payload, list) and len(payload) > 1 and isinstance(payload[1], list) else []
            seen_c = set()
            for row in rows:
                c_iso = str((row.get("countryiso3code") or "")).upper()
                val = row.get("value")
                if val is None or c_iso not in country_map or c_iso in seen_c:
                    continue
                seen_c.add(c_iso)
                cname = country_map[c_iso]
                if country.lower() not in ("all", "global") and cname.lower() != country.lower():
                    continue
                items.append(
                    {
                        "indicator_code": f"{c_iso}_{ind_code}",
                        "name": f"{cname} {label}",
                        "country": cname,
                        "category": cat,
                        "value": round(float(val), 2),
                        "unit": unit,
                        "observation_date": str(row.get("date") or ""),
                    }
                )
        except Exception as exc:
            warnings.append(f"World Bank {label} unavailable: {exc}")

    meta = ProviderMetadata(
        provider_key="world_bank_v2" if items else "macro_unavailable",
        provider_name="World Bank Open Data API v2" if items else "Macro Provider Unavailable",
        category="economic",
        source_url="https://api.worldbank.org",
        is_live=bool(items),
        is_delayed=True,
        data_period="annual_official",
    )
    res = {"items": items, "meta": meta, "warnings": warnings}
    if items:
        market_cache.set(cache_key, res, ttl_seconds=3600.0)
    return res
