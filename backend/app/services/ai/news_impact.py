"""AI news sentiment and financial impact analysis service."""

import json
from typing import Optional

from app.core.config import Settings
from app.integrations.openai_client import sanitize_untrusted_text
from app.services.ai.domain_helper import run_domain_ai_insight
from app.services.ai.prompt_templates import build_news_impact_prompt
from app.services.ai.response_validation import DomainInsightResponse
from app.services.intelligence_service import get_news_feed


def analyze_news_impact(
    settings: Settings,
    query: Optional[str] = None,
    category: Optional[str] = None,
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    feed = get_news_feed(settings, query=query, category=category, limit=8)
    safe_articles = [
        {
            "title": sanitize_untrusted_text(str(a.get("title") or ""), 220),
            "summary": sanitize_untrusted_text(str(a.get("summary") or ""), 500),
            "category": a.get("raw_category"),
            "publisher": a.get("publisher"),
            "country": a.get("country"),
            "related_symbols": a.get("related_symbols"),
            "published_at": a.get("published_at"),
        }
        for a in feed["items"]
    ]
    ctx = {"articles": safe_articles, "freshness": feed["freshness"]}
    return run_domain_ai_insight(
        settings,
        domain="news_impact",
        subject=query or category or "Global News",
        context=ctx,
        news_items=feed["items"],
        custom_prompt=build_news_impact_prompt(json.dumps(ctx, default=str)),
        user_id=user_id,
    )
