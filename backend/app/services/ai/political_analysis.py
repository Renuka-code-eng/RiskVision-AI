"""AI political and regulatory risk analysis service."""

from typing import Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse
from app.services.intelligence_service import get_country_risks_feed, get_events_feed


def analyze_political_risk(
    settings: Settings,
    country: Optional[str] = None,
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    events = get_events_feed(settings, country=country)["items"]
    pol_events = [e for e in events if e["event_type"] in {"political", "regulatory"}]
    countries = get_country_risks_feed(settings)["items"]
    return run_domain_ai_insight(
        settings,
        domain="political",
        subject=country or "Global Policy",
        context={"political_events": pol_events, "country_risks": countries},
        events_items=pol_events,
        user_id=user_id,
    )
