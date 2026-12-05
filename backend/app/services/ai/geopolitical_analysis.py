"""AI geopolitical risk analysis service."""

from typing import Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse
from app.services.intelligence_service import get_country_risks_feed, get_events_feed


def analyze_geopolitical_risk(
    settings: Settings,
    country: Optional[str] = None,
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    geo_events = get_events_feed(settings, event_type="geopolitical", country=country)["items"]
    countries = get_country_risks_feed(settings)["items"]
    return run_domain_ai_insight(
        settings,
        domain="geopolitical",
        subject=country or "Global Geopolitics",
        context={"geopolitical_events": geo_events, "country_risks": countries},
        events_items=geo_events,
        user_id=user_id,
    )
