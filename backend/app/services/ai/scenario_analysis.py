"""AI scenario analysis interpretation service."""

from typing import Any, Dict, Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse


def analyze_scenario(
    settings: Settings,
    scenario_payload: Dict[str, Any],
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    return run_domain_ai_insight(
        settings,
        domain="scenario",
        subject=str(scenario_payload.get("name") or "Macro Scenario"),
        context={
            "scenario_assumptions": scenario_payload,
            "rule": "Treat scenario as hypothetical; disclose assumptions clearly and avoid return guarantees.",
        },
        user_id=user_id,
    )
