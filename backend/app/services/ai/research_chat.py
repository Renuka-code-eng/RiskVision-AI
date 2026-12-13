"""Authenticated ChatGPT financial research assistant with user-scoped conversation history."""

import json
import logging
from typing import Any, Dict, List, Optional

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import get_user_supabase_client
from app.integrations.ai_common import sanitize_untrusted_text
from app.integrations.ai_provider import get_ai_client
from app.repositories.base import BaseRepository
from app.services.ai.context_builder import assemble_stock_research_context
from app.services.ai.prompt_templates import (
    CORE_SAFETY_DIRECTIVE,
    build_research_chat_prompt,
)
from app.services.ai.response_validation import (
    ResearchChatModel,
    ResearchChatResponse,
    build_trusted_citations,
)
from app.services.intelligence_service import get_events_feed, get_news_feed

logger = logging.getLogger(__name__)
MAX_HISTORY_MESSAGES = 10


def ask_research_assistant(
    settings: Settings,
    current_user: AuthenticatedUser,
    *,
    question: str,
    symbol: Optional[str] = None,
    exchange: str = "NSE",
    conversation_id: Optional[str] = None,
) -> ResearchChatResponse:
    """Answer an analyst question using retrieved context and user-scoped Supabase conversation history."""
    client = get_user_supabase_client(settings, current_user.access_token)
    conv_repo = BaseRepository(client, "ai_conversations", {"created_at", "updated_at"})
    msg_repo = BaseRepository(client, "ai_messages", {"created_at"})

    if conversation_id:
        conv_repo.verify_ownership(conversation_id, current_user.id)
        active_conv_id = conversation_id
    else:
        title = (
            f"{symbol.upper()} Research: {question[:48]}"
            if symbol
            else f"Risk Research: {question[:48]}"
        )
        created_conv = conv_repo.create(
            {
                "user_id": current_user.id,
                "title": title,
                "context_type": "stock" if symbol else "general",
                "context_symbol": symbol.upper() if symbol else None,
            }
        )
        active_conv_id = str(created_conv["id"])

    # Load recent conversation history (bounded for cost & context window safety)
    hist_resp = (
        client.table("ai_messages")
        .select("role,content,created_at")
        .eq("conversation_id", active_conv_id)
        .order("created_at", desc=True)
        .limit(MAX_HISTORY_MESSAGES)
        .execute()
    )
    history_rows = list(reversed(hist_resp.data or []))
    history_text = (
        "\n".join(f"{r['role'].upper()}: {r['content']}" for r in history_rows)
        or "(New conversation)"
    )

    # Assemble grounded context
    if symbol:
        context, news_items, events_items = assemble_stock_research_context(
            settings=settings, symbol=symbol, exchange=exchange, period="3M"
        )
        subject = symbol.upper()
    else:
        news_items = get_news_feed(settings, limit=5)["items"]
        events_items = get_events_feed(settings)["items"][:5]
        context: Dict[str, Any] = {
            "retrieved_news": news_items,
            "retrieved_events": events_items,
        }
        subject = "Global Markets"

    safe_question = sanitize_untrusted_text(question, max_len=1500)
    prompt = build_research_chat_prompt(
        question=safe_question,
        context_json=json.dumps(context, default=str),
        history_text=history_text,
    )

    ai_client = get_ai_client(settings)
    parsed, usage_meta = ai_client.generate_structured(
        namespace=f"chat:{active_conv_id}",
        system_prompt=CORE_SAFETY_DIRECTIVE,
        user_prompt=prompt,
        response_model=ResearchChatModel,
        user_id=current_user.id,
        conversation_id=active_conv_id,
        use_cache=False,
    )

    # Persist user message & assistant reply under user's RLS scope
    msg_repo.create(
        {
            "conversation_id": active_conv_id,
            "role": "user",
            "content": safe_question,
        }
    )
    stored_assistant = msg_repo.create(
        {
            "conversation_id": active_conv_id,
            "role": "assistant",
            "content": parsed.analysis_response,
            "model_name": usage_meta.model_name,
            "facts_section": parsed.factual_grounding,
            "analysis_section": parsed.analysis_response,
            "uncertainty_note": parsed.uncertainty_note,
            "token_count": usage_meta.total_tokens,
        }
    )
    msg_id = str(stored_assistant["id"])
    citations = build_trusted_citations(news_items, events_items, subject)

    try:
        cit_rows = [
            {
                "message_id": msg_id,
                "source_title": c.title,
                "source_type": c.source_type if c.source_type in {"market_data", "financial_statement", "news", "global_event", "calculation", "filing"} else "news",
                "source_url": c.source_url,
                "published_at": c.published_at if "T" in c.published_at else None,
            }
            for c in citations
        ]
        if cit_rows:
            client.table("ai_source_citations").insert(cit_rows).execute()
    except Exception as exc:
        logger.warning("Failed storing message citations: %s", exc)

    return ResearchChatResponse(
        conversation_id=active_conv_id,
        message_id=msg_id,
        model_name=usage_meta.model_name,
        factual_grounding=parsed.factual_grounding,
        analysis_response=parsed.analysis_response,
        uncertainty_note=parsed.uncertainty_note,
        follow_up_questions=parsed.follow_up_questions,
        source_citations=citations,
        usage=usage_meta.model_dump(),
    )
