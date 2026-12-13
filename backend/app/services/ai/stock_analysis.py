"""AI Stock Intelligence orchestration service."""

import json
import logging
from typing import Optional

from app.core.config import Settings
from app.database.supabase_client import get_admin_supabase_client
from app.integrations.ai_provider import get_ai_client
from app.services.ai.context_builder import assemble_stock_research_context
from app.services.ai.prompt_templates import (
    CORE_SAFETY_DIRECTIVE,
    PROMPT_VERSION,
    build_stock_analysis_prompt,
)
from app.services.ai.response_validation import (
    StockIntelligenceModel,
    StockIntelligenceResponse,
    build_trusted_citations,
)

logger = logging.getLogger(__name__)


def generate_ai_stock_analysis(
    settings: Settings,
    symbol: str,
    exchange: str = "NSE",
    period: str = "3M",
    user_id: Optional[str] = None,
) -> StockIntelligenceResponse:
    """Retrieve verified data, call OpenAI Structured Outputs, validate, cite, and persist."""
    context, relevant_news, relevant_events = assemble_stock_research_context(
        settings=settings,
        symbol=symbol,
        exchange=exchange,
        period=period,
    )

    context_json = json.dumps(context, default=str)
    user_prompt = build_stock_analysis_prompt(context_json)

    ai_client = get_ai_client(settings)
    parsed, usage_meta = ai_client.generate_structured(
        namespace=f"stock_analysis:{symbol.upper()}:{exchange.upper()}:{period}",
        system_prompt=CORE_SAFETY_DIRECTIVE,
        user_prompt=user_prompt,
        response_model=StockIntelligenceModel,
        user_id=user_id,
    )

    citations = build_trusted_citations(relevant_news, relevant_events, symbol.upper())
    comp_score = context["quantitative_metrics"].get("composite_risk_score") or {}
    coverage = float(comp_score.get("data_coverage", 1.0 if context["quantitative_metrics"].get("available") else 0.0))

    result = StockIntelligenceResponse(
        company=str(context["company_profile"]["company"]),
        symbol=symbol.upper(),
        exchange=exchange.upper(),
        prompt_version=PROMPT_VERSION,
        model_name=usage_meta.model_name,
        cached=usage_meta.cached,
        data_coverage=coverage,
        executive_summary=parsed.executive_summary,
        historical_performance=parsed.historical_performance,
        financial_health=parsed.financial_health,
        news_analysis=parsed.news_analysis,
        political_risk=parsed.political_risk,
        geopolitical_risk=parsed.geopolitical_risk,
        climate_risk=parsed.climate_risk,
        potential_losses=parsed.potential_losses,
        bullish_scenario=parsed.bullish_scenario,
        base_scenario=parsed.base_scenario,
        bearish_scenario=parsed.bearish_scenario,
        key_watchpoints=parsed.key_watchpoints,
        source_citations=citations,
        confidence_level=parsed.confidence_level,
        limitations=parsed.limitations,
        usage=usage_meta.model_dump(),
    )

    # Persist analysis & trusted citations when user_id or admin client is available
    try:
        admin = get_admin_supabase_client(settings)
        admin.table("ai_analyses").insert(
            {
                "id": result.analysis_id,
                "user_id": user_id,
                "entity_type": "stock",
                "symbol": result.symbol,
                "analysis_type": "ai_stock_intelligence",
                "model_name": result.model_name,
                "executive_summary": result.executive_summary.company_overview,
                "factual_observations": result.executive_summary.positive_factors
                + result.executive_summary.negative_factors,
                "risk_interpretation": result.executive_summary.financial_health_assessment,
                "uncertainty_disclosure": "; ".join(result.limitations),
                "is_public": user_id is None,
            }
        ).execute()

        citation_rows = [
            {
                "analysis_id": result.analysis_id,
                "source_title": c.title,
                "source_type": c.source_type if c.source_type in {"market_data", "financial_statement", "news", "global_event", "calculation", "filing"} else "news",
                "source_url": c.source_url,
                "published_at": c.published_at if "T" in c.published_at else None,
            }
            for c in citations
        ]
        if citation_rows:
            admin.table("ai_source_citations").insert(citation_rows).execute()
    except Exception as exc:
        logger.warning("Unable to persist ai_analyses record: %s", exc)

    return result
