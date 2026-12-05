"""AI physical and transition climate risk analysis service."""

from typing import Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse
from app.services.intelligence_service import get_events_feed


def analyze_climate_risk(
    settings: Settings,
    country: Optional[str] = None,
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    cli_events = get_events_feed(settings, event_type="climate", country=country)["items"]
    return run_domain_ai_insight(
        settings,
        domain="climate",
        subject=country or "Physical & Transition Climate Risk",
        context={
            "climate_events": cli_events,
            "instruction": "Separate physical climate hazards from carbon/regulatory transition risks. Do not infer company impact without evidence.",
        },
        events_items=cli_events,
        user_id=user_id,
    )
