"""AI market & macroeconomic analysis service."""

from typing import Optional

from app.core.config import Settings
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.response_validation import DomainInsightResponse
from app.services.intelligence_service import get_macro_indicators_feed, get_news_feed


def analyze_market_conditions(
    settings: Settings,
    region: str = "GLOBAL",
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    macro = get_macro_indicators_feed(settings, country="all")["items"]
    news = get_news_feed(settings, category="economy", limit=5)["items"]
    return run_domain_ai_insight(
        settings,
        domain="market",
        subject=f"Market & Macro ({region})",
        context={"macro_indicators": macro, "macro_news": news},
        news_items=news,
        user_id=user_id,
    )
