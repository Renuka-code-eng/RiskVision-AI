"""Data normalization, timestamp validation, verification tagging, and deduplication."""

from datetime import datetime, timezone
import hashlib
from typing import Any, Callable, Dict, Iterable, List, Optional, Tuple

from app.integrations.base import ProviderMetadata

# Maps extended Phase 5 categories onto the DB news_articles.category constraint while preserving raw category
NEWS_CATEGORY_TO_DB: Dict[str, str] = {
    "financial_markets": "market",
    "market": "market",
    "corporate": "corporate",
    "economy": "macro",
    "macro": "macro",
    "politics": "political",
    "political": "political",
    "geopolitics": "geopolitical",
    "geopolitical": "geopolitical",
    "climate": "climate",
    "technology": "corporate",
    "energy": "market",
    "trade": "geopolitical",
    "regulations": "regulatory",
    "regulatory": "regulatory",
}

ALLOWED_VERIFICATION_STATUSES = {
    "confirmed",
    "officially_reported",
    "reported_unverified",
    "alleged",
    "unverified",
}


def parse_timestamp_safe(raw_ts: Any) -> Tuple[str, bool]:
    """Parse an arbitrary timestamp string into ISO-8601 UTC; return (iso_str, was_valid)."""
    if isinstance(raw_ts, datetime):
        dt = raw_ts if raw_ts.tzinfo else raw_ts.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat(), True

    if isinstance(raw_ts, str) and raw_ts.strip():
        candidate = raw_ts.strip().replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(candidate)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc).isoformat(), True
        except ValueError:
            pass

    return datetime.now(timezone.utc).isoformat(), False


def compute_dedup_key(parts: Iterable[str]) -> str:
    """Create a deterministic SHA-256 fingerprint for duplicate detection."""
    joined = "|".join(p.strip().lower() for p in parts if p)
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()[:32]


def normalize_news_article(raw: Dict[str, Any], meta: ProviderMetadata) -> Optional[Dict[str, Any]]:
    """Normalize a raw provider news payload into a structured, source-attributed record."""
    title = str(raw.get("title") or "").strip()
    source_url = str(raw.get("source_url") or raw.get("url") or "").strip()
    if not title or not source_url:
        return None

    raw_cat = str(raw.get("category") or "market").strip().lower().replace(" ", "_")
    db_cat = NEWS_CATEGORY_TO_DB.get(raw_cat, "market")
    published_iso, ts_valid = parse_timestamp_safe(raw.get("published_at") or raw.get("publishedAt"))

    explicit_q = str(raw.get("data_quality_status") or "").strip().lower()
    if explicit_q == "unverified":
        quality = "unverified"
    else:
        quality = "sample" if not meta.is_live else ("verified" if ts_valid else "provisional")
    dedup_id = compute_dedup_key([source_url])

    return {
        "external_id": str(raw.get("external_id") or dedup_id),
        "title": title,
        "summary": str(raw.get("summary") or raw.get("description") or "").strip() or None,
        "content_snippet": str(raw.get("content_snippet") or raw.get("content") or "").strip() or None,
        "category": db_cat,
        "raw_category": raw_cat,
        "publisher": str(raw.get("publisher") or meta.provider_name).strip(),
        "author": str(raw.get("author") or "").strip() or None,
        "source_url": source_url,
        "country": str(raw.get("country") or "Global").strip(),
        "sector": str(raw.get("sector") or "").strip() or None,
        "related_symbols": list(raw.get("related_symbols") or []),
        "sentiment": str(raw.get("sentiment") or "neutral").lower(),
        "data_quality_status": quality,
        "published_at": published_iso,
        "retrieved_at": meta.retrieved_at.isoformat(),
        "provider_name": meta.provider_name,
        "is_delayed": meta.is_delayed,
    }


def normalize_global_event(raw: Dict[str, Any], meta: ProviderMetadata) -> Optional[Dict[str, Any]]:
    """Normalize a raw political/geopolitical/climate event while preserving verification status."""
    title = str(raw.get("title") or "").strip()
    summary = str(raw.get("summary") or raw.get("description") or "").strip()
    if not title or not summary:
        return None

    raw_verification = str(raw.get("verification_status") or "reported_unverified").strip().lower()
    if raw_verification not in ALLOWED_VERIFICATION_STATUSES:
        raw_verification = "reported_unverified"

    # Map detailed Phase 5 verification statuses to DB global_events check constraint
    db_verification = (
        "verified"
        if raw_verification in {"confirmed", "officially_reported"}
        else ("developing" if raw_verification in {"alleged", "unverified"} else "reported")
    )

    event_iso, _ = parse_timestamp_safe(raw.get("event_timestamp") or raw.get("event_date"))
    published_iso, _ = parse_timestamp_safe(raw.get("published_at") or event_iso)

    return {
        "title": title,
        "summary": summary,
        "event_type": str(raw.get("event_type") or "geopolitical").lower(),
        "severity": str(raw.get("severity") or "moderate").lower(),
        "country": str(raw.get("country") or "Global").strip(),
        "region": str(raw.get("region") or "Global").strip(),
        "location": str(raw.get("location") or "").strip() or None,
        "latitude": raw.get("latitude"),
        "longitude": raw.get("longitude"),
        "source_name": str(raw.get("source_name") or meta.provider_name).strip(),
        "source_url": str(raw.get("source_url") or meta.source_url or "").strip() or None,
        "verification_status": db_verification,
        "detailed_verification_status": raw_verification,
        "affected_sectors": list(raw.get("affected_sectors") or []),
        "related_companies": list(raw.get("related_companies") or []),
        "evidence_note": str(raw.get("evidence_note") or "").strip() or None,
        "sub_category": str(raw.get("sub_category") or "").strip() or None,
        "event_timestamp": event_iso,
        "published_at": published_iso,
        "retrieved_at": meta.retrieved_at.isoformat(),
        "provider_name": meta.provider_name,
        "is_delayed": meta.is_delayed,
    }


def deduplicate_records(
    records: List[Dict[str, Any]],
    key_fn: Callable[[Dict[str, Any]], str],
) -> Tuple[List[Dict[str, Any]], int]:
    """Deduplicate normalized records preserving first occurrence; return (unique, duplicates_removed)."""
    seen: set[str] = set()
    unique: List[Dict[str, Any]] = []
    dups = 0
    for rec in records:
        k = key_fn(rec)
        if k in seen:
            dups += 1
            continue
        seen.add(k)
        unique.append(rec)
    return unique, dups
