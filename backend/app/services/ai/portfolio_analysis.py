"""AI portfolio risk analysis service grounded in Phase 4 quantitative metrics."""

from typing import Any, Dict, Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse


def analyze_portfolio_risk(
    settings: Settings,
    portfolio_metrics: Dict[str, Any],
    portfolio_name: str = "Active Portfolio",
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    return run_domain_ai_insight(
        settings,
        domain="portfolio",
        subject=portfolio_name,
        context={"portfolio_quantitative_metrics": portfolio_metrics},
        user_id=user_id,
    )
