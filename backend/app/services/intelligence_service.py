"""Global risk intelligence ingestion, normalization, deduplication, and query service."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.calculations import (
    compute_composite_risk_score,
    compute_drawdown,
    compute_liquidity_analytics,
    compute_performance,
    compute_returns_from_prices,
    compute_sharpe_ratio,
    compute_volatility,
)
from app.core.config import Settings
from app.database.supabase_client import get_admin_supabase_client
from app.integrations.base import ProviderError, ProviderMetadata
from app.integrations.normalizer import (
    deduplicate_records,
    normalize_global_event,
    normalize_news_article,
)
from app.integrations.providers import (
    ConfigurableMarketDataProvider,
    ConfigurableNewsProvider,
    FixtureClimateProvider,
    FixtureCountryRiskProvider,
    FixtureEconomicProvider,
    FixtureGeopoliticalProvider,
    FixturePoliticalProvider,
)


def build_freshness_meta(meta: ProviderMetadata, coverage: float = 1.0) -> Dict[str, Any]:
    """Construct transparent freshness & attribution metadata (never labeling delayed data as live)."""
    warning = (
        None
        if meta.is_live and not meta.is_delayed
        else "Delayed or sample fixture data displayed; verify against primary sources."
    )
    return {
        "last_updated_at": meta.retrieved_at.isoformat(),
        "provider_name": meta.provider_name,
        "provider_key": meta.provider_key,
        "data_period": meta.data_period,
        "data_coverage": coverage,
        "is_live": meta.is_live,
        "is_delayed": meta.is_delayed,
        "freshness_warning": warning,
    }


def get_news_feed(
    settings: Settings,
    query: Optional[str] = None,
    category: Optional[str] = None,
    country: Optional[str] = None,
    company: Optional[str] = None,
    sector: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    limit: int = 20,
) -> Dict[str, Any]:
    """Fetch, normalize, deduplicate, and filter news articles with graceful provider fallback."""
    provider = ConfigurableNewsProvider(settings)
    meta = provider.metadata
    warnings: List[str] = []

    try:
        raw_items = provider.fetch_articles(query=query, category=category, limit=limit)
    except ProviderError as exc:
        warnings.append(f"Primary news provider error ({exc}); falling back to empty/safe result.")
        raw_items = []

    normalized = [
        item
        for raw in raw_items
        if (item := normalize_news_article(raw, meta)) is not None
    ]
    deduped, dups_removed = deduplicate_records(normalized, lambda r: str(r["source_url"]).lower())
    if dups_removed > 0:
        warnings.append(f"Deduplicated {dups_removed} duplicate article(s).")

    filtered = []
    for item in deduped:
        if category and category != "all":
            if item["raw_category"] != category.lower() and item["category"] != category.lower():
                continue
        if country and country != "all" and item["country"].lower() != country.lower():
            continue
        if sector and sector != "all" and (item.get("sector") or "").lower() != sector.lower():
            continue
        if company:
            comp_q = company.strip().upper()
            if not any(comp_q in sym.upper() for sym in item.get("related_symbols", [])) and comp_q not in item["title"].upper():
                continue
        if query:
            q_low = query.strip().lower()
            if q_low not in item["title"].lower() and q_low not in (item.get("summary") or "").lower():
                continue
        if date_from and item["published_at"][:10] < date_from:
            continue
        if date_to and item["published_at"][:10] > date_to:
            continue
        filtered.append(item)

    return {
        "items": filtered,
        "total": len(filtered),
        "freshness": build_freshness_meta(meta),
        "warnings": warnings,
    }


def get_events_feed(
    settings: Settings,
    event_type: Optional[str] = None,
    country: Optional[str] = None,
    sector: Optional[str] = None,
    verification_status: Optional[str] = None,
) -> Dict[str, Any]:
    """Aggregate, normalize, and deduplicate political, geopolitical, and climate events."""
    pol = FixturePoliticalProvider()
    geo = FixtureGeopoliticalProvider()
    cli = FixtureClimateProvider()

    combined: List[Dict[str, Any]] = []
    for raw in pol.fetch_political_events():
        if norm := normalize_global_event(raw, pol.metadata):
            combined.append(norm)
    for raw in geo.fetch_geopolitical_events():
        if norm := normalize_global_event(raw, geo.metadata):
            combined.append(norm)
    for raw in cli.fetch_climate_events():
        if norm := normalize_global_event(raw, cli.metadata):
            combined.append(norm)

    deduped, _ = deduplicate_records(combined, lambda r: f"{r['title'].lower()}|{r['event_timestamp'][:10]}")

    filtered = []
    for ev in deduped:
        if event_type and event_type != "all" and ev["event_type"] != event_type.lower():
            continue
        if country and country != "all" and ev["country"].lower() != country.lower():
            continue
        if sector and sector != "all":
            if not any(sector.lower() in s.lower() for s in ev.get("affected_sectors", [])):
                continue
        if verification_status and verification_status != "all":
            if ev["detailed_verification_status"] != verification_status.lower():
                continue
        filtered.append(ev)

    return {
        "items": filtered,
        "total": len(filtered),
        "freshness": build_freshness_meta(geo.metadata),
        "warnings": [],
    }


def get_country_risks_feed(settings: Settings) -> Dict[str, Any]:
    provider = FixtureCountryRiskProvider()
    items = provider.fetch_country_risks()
    return {
        "items": items,
        "total": len(items),
        "freshness": build_freshness_meta(provider.metadata),
        "warnings": [],
    }


def get_macro_indicators_feed(settings: Settings, country: str = "all") -> Dict[str, Any]:
    provider = FixtureEconomicProvider()
    items = provider.fetch_indicators(country=country)
    return {
        "items": items,
        "total": len(items),
        "freshness": build_freshness_meta(provider.metadata),
        "warnings": [],
    }


def get_stock_calculated_analytics(
    settings: Settings,
    symbol: str,
    exchange: str = "NSE",
    period: str = "3M",
    benchmark_symbol: str = "NIFTY50",
) -> Dict[str, Any]:
    """Fetch price history from market provider and execute Phase 4 backend quantitative calculations."""
    provider = ConfigurableMarketDataProvider(settings)
    meta = provider.metadata
    warnings: List[str] = []

    try:
        bars = provider.fetch_historical_prices(symbol=symbol, exchange=exchange, period=period)
        bench_bars = provider.fetch_historical_prices(
            symbol=benchmark_symbol, exchange="NSE", period=period
        )
    except ProviderError as exc:
        warnings.append(f"Live provider unavailable ({exc}); switching to labeled sample series.")
        fallback = ConfigurableMarketDataProvider(Settings(MARKET_DATA_API_KEY=""))
        meta = fallback.metadata
        bars = fallback.fetch_historical_prices(symbol=symbol, exchange=exchange, period=period)
        bench_bars = fallback.fetch_historical_prices(
            symbol=benchmark_symbol, exchange="NSE", period=period
        )

    closes = [b["close"] for b in bars]
    volumes = [b["volume"] for b in bars]
    timestamps = [b["timestamp"] for b in bars]
    bench_closes = [b["close"] for b in bench_bars]

    perf = compute_performance(
        prices=closes, timestamps=timestamps, benchmark_prices=bench_closes
    )
    vol = compute_volatility(
        prices=closes, timestamps=timestamps, benchmark_prices=bench_closes
    )
    dd = compute_drawdown(prices=closes, timestamps=timestamps)
    ret_res = compute_returns_from_prices(prices=closes, timestamps=timestamps)
    sharpe = compute_sharpe_ratio(ret_res["returns"])  # type: ignore[arg-type]
    liq = compute_liquidity_analytics(closes=closes, volumes=volumes)
    risk_score = compute_composite_risk_score(
        annualized_volatility_pct=float(vol["annualized_volatility_percent"]),  # type: ignore[arg-type]
        max_drawdown_magnitude_pct=float(dd["drawdown_magnitude_percent"]),  # type: ignore[arg-type]
        beta=1.0,
    )

    all_warnings = warnings + list(liq["warnings"]) + list(risk_score["warnings"])  # type: ignore[arg-type]

    return {
        "symbol": symbol.upper(),
        "exchange": exchange.upper(),
        "latest_price": closes[-1],
        "previous_close": closes[-2] if len(closes) >= 2 else closes[-1],
        "bars": bars,
        "performance": perf,
        "volatility": vol,
        "drawdown": dd,
        "sharpe": sharpe,
        "liquidity": liq,
        "risk_score": risk_score,
        "freshness": build_freshness_meta(meta),
        "warnings": all_warnings,
    }


def persist_intelligence_to_supabase(settings: Settings) -> Dict[str, Any]:
    """Ingest normalized news, global events, and country risk into Supabase PostgreSQL with deduplication."""
    admin = get_admin_supabase_client(settings)
    news_feed = get_news_feed(settings, limit=25)
    events_feed = get_events_feed(settings)
    country_feed = get_country_risks_feed(settings)

    # Upsert data source registry rows
    for src_key, src_name, cat, is_live in [
        ("fixture_news", "RiskVision Sample News Fixtures (Demo)", "news", False),
        ("fixture_geopolitical", "RiskVision Geopolitical Fixtures (Demo)", "geopolitical", False),
        ("fixture_climate", "RiskVision Climate Risk Fixtures (Demo)", "climate", False),
    ]:
        admin.table("data_sources").upsert(
            {
                "provider_key": src_key,
                "provider_name": src_name,
                "category": cat,
                "is_active": True,
                "metadata": {"is_live": is_live},
            },
            on_conflict="provider_key",
        ).execute()

    # Upsert news_articles deduplicating on source_url
    news_rows = [
        {
            "external_id": item["external_id"],
            "title": item["title"],
            "summary": item["summary"],
            "content_snippet": item["content_snippet"],
            "category": item["category"],
            "publisher": item["publisher"],
            "author": item["author"],
            "source_url": item["source_url"],
            "country": item["country"],
            "data_quality_status": item["data_quality_status"],
            "published_at": item["published_at"],
            "retrieved_at": item["retrieved_at"],
        }
        for item in news_feed["items"]
    ]
    if news_rows:
        admin.table("news_articles").upsert(news_rows, on_conflict="source_url").execute()

    # Upsert country_risk_assessments deduplicating on country_code
    country_rows = [
        {
            **c,
            "assessed_at": datetime.now(timezone.utc).isoformat(),
        }
        for c in country_feed["items"]
    ]
    if country_rows:
        admin.table("country_risk_assessments").upsert(
            country_rows, on_conflict="country_code"
        ).execute()

    # Insert global_events skipping existing titles
    existing_titles_resp = admin.table("global_events").select("title").execute()
    existing_titles = {str(r["title"]).lower() for r in (existing_titles_resp.data or [])}
    new_events = [
        {
            "title": ev["title"],
            "summary": ev["summary"],
            "event_type": ev["event_type"],
            "severity": ev["severity"],
            "country": ev["country"],
            "region": ev["region"],
            "latitude": ev["latitude"],
            "longitude": ev["longitude"],
            "source_name": ev["source_name"],
            "source_url": ev["source_url"],
            "verification_status": ev["verification_status"],
            "event_timestamp": ev["event_timestamp"],
            "published_at": ev["published_at"],
            "retrieved_at": ev["retrieved_at"],
        }
        for ev in events_feed["items"]
        if ev["title"].lower() not in existing_titles
    ]
    if new_events:
        admin.table("global_events").insert(new_events).execute()

    # Log ingestion audit record
    total_processed = len(news_rows) + len(country_rows) + len(new_events)
    admin.table("data_ingestion_logs").insert(
        {
            "job_name": "phase5_intelligence_sync",
            "entity_type": "news_events_country_risk",
            "status": "succeeded",
            "records_processed": total_processed,
            "records_failed": 0,
            "completed_at": datetime.now(timezone.utc).isoformat(),
            "metadata": {
                "news_upserted": len(news_rows),
                "countries_upserted": len(country_rows),
                "events_inserted": len(new_events),
            },
        }
    ).execute()

    return {
        "news_upserted": len(news_rows),
        "countries_upserted": len(country_rows),
        "events_inserted": len(new_events),
        "total_processed": total_processed,
    }
