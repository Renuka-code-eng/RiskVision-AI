"""Shared domain AI analysis runner avoiding duplicate OpenAI orchestration logic."""

import json
from typing import Any, Dict, List, Optional

from app.core.config import Settings
from app.integrations.openai_client import OpenAIServiceClient
from app.services.ai.prompt_templates import (
    CORE_SAFETY_DIRECTIVE,
    PROMPT_VERSION,
    build_domain_risk_prompt,
)
from app.services.ai.response_validation import (
    DomainInsightModel,
    DomainInsightResponse,
    TrustedSourceCitation,
    build_trusted_citations,
)


def run_domain_ai_insight(
    settings: Settings,
    *,
    domain: str,
    subject: str,
    context: Dict[str, Any],
    news_items: Optional[List[Dict[str, Any]]] = None,
    events_items: Optional[List[Dict[str, Any]]] = None,
    custom_prompt: Optional[str] = None,
    user_id: Optional[str] = None,
) -> DomainInsightResponse:
    """Execute a structured domain AI analysis with verified citations attached."""
    context_json = json.dumps(context, default=str)
    prompt = custom_prompt or build_domain_risk_prompt(domain, context_json)

    ai_client = OpenAIServiceClient(settings)
    parsed, usage_meta = ai_client.generate_structured(
        namespace=f"domain:{domain}:{subject}",
        system_prompt=CORE_SAFETY_DIRECTIVE,
        user_prompt=prompt,
        response_model=DomainInsightModel,
        user_id=user_id,
    )

    citations: List[TrustedSourceCitation] = build_trusted_citations(
        news_items or [], events_items or [], subject
    )

    return DomainInsightResponse(
        domain=domain,
        subject=subject,
        prompt_version=PROMPT_VERSION,
        model_name=usage_meta.model_name,
        cached=usage_meta.cached,
        insight=parsed,
        source_citations=citations,
        usage=usage_meta.model_dump(),
    )
