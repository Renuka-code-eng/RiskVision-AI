"""AI conversations, grounded message storage, and provider-agnostic AI intelligence endpoints (default: Google Gemini)."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, Request, status
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_optional_user, verify_bearer_token
from app.database.supabase_client import get_user_supabase_client
from app.integrations.ai_common import (
    DAILY_TOKEN_QUOTA_PER_USER,
    MAX_REQUESTS_PER_MINUTE,
    check_user_rate_limit,
)
from app.repositories.base import BaseRepository
from app.schemas.common import ApiResponse
from app.schemas.domain import (
    AIConversationCreate,
    AIConversationResponse,
    AIMessageCreate,
    AIMessageResponse,
)
from app.services.ai.climate_analysis import analyze_climate_risk
from app.services.ai.geopolitical_analysis import analyze_geopolitical_risk
from app.services.ai.market_analysis import analyze_market_conditions
from app.services.ai.news_impact import analyze_news_impact
from app.services.ai.political_analysis import analyze_political_risk
from app.services.ai.portfolio_analysis import analyze_portfolio_risk
from app.services.ai.research_chat import ask_research_assistant
from app.services.ai.response_validation import (
    DomainInsightResponse,
    ResearchChatResponse,
    StockIntelligenceResponse,
)
from app.services.ai.scenario_analysis import analyze_scenario
from app.services.ai.stock_analysis import generate_ai_stock_analysis
from app.services.domain_service import UserOwnedDomainService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/ai", tags=["AI Intelligence"])


class StockAnalysisRequest(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=32)
    exchange: str = Field(default="NSE", min_length=1, max_length=16)
    period: str = Field(default="3M", min_length=1, max_length=16)


class NewsImpactRequest(BaseModel):
    query: Optional[str] = Field(default=None, max_length=120)
    category: Optional[str] = Field(default=None, max_length=64)


class CountryRiskAIRequest(BaseModel):
    country: Optional[str] = Field(default=None, max_length=80)


class PortfolioAIRequest(BaseModel):
    portfolio_name: str = Field(default="Active Portfolio", max_length=120)
    portfolio_metrics: Dict[str, Any] = Field(default_factory=dict)


class MarketAIRequest(BaseModel):
    region: str = Field(default="GLOBAL", max_length=64)


class ScenarioAIRequest(BaseModel):
    scenario_payload: Dict[str, Any] = Field(default_factory=dict)


class ResearchChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=2000)
    symbol: Optional[str] = Field(default=None, max_length=32)
    exchange: str = Field(default="NSE", max_length=16)
    conversation_id: Optional[str] = None


def _resolve_user_or_limit_anon(
    current_user: Optional[AuthenticatedUser], request: Request
) -> Optional[str]:
    if current_user is not None:
        return current_user.id
    client_host = request.client.host if request.client else "unknown"
    check_user_rate_limit(f"anon:{client_host}")
    return None


@router.post(
    "/stock-analysis",
    response_model=ApiResponse[StockIntelligenceResponse],
    summary="Generate structured AI stock risk & fundamental intelligence",
)
def run_stock_analysis(
    payload: StockAnalysisRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[StockIntelligenceResponse]:
    result = generate_ai_stock_analysis(
        settings,
        symbol=payload.symbol,
        exchange=payload.exchange,
        period=payload.period,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI stock intelligence generated")


@router.post(
    "/news-impact",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Analyze financial & operational impact of recent news feed",
)
def run_news_impact(
    payload: NewsImpactRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_news_impact(
        settings,
        query=payload.query,
        category=payload.category,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI news impact analysis generated")


@router.post(
    "/political",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI political & regulatory risk analysis",
)
def run_political_risk(
    payload: CountryRiskAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_political_risk(
        settings,
        country=payload.country,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI political risk analysis generated")


@router.post(
    "/geopolitical",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI geopolitical & supply-chain risk analysis",
)
def run_geopolitical_risk(
    payload: CountryRiskAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_geopolitical_risk(
        settings,
        country=payload.country,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI geopolitical risk analysis generated")


@router.post(
    "/climate",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI climate physical & transition risk analysis",
)
def run_climate_risk(
    payload: CountryRiskAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_climate_risk(
        settings,
        country=payload.country,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI climate risk analysis generated")


@router.post(
    "/portfolio",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI portfolio risk interpretation from quantitative metrics",
)
def run_portfolio_risk_ai(
    payload: PortfolioAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_portfolio_risk(
        settings,
        portfolio_metrics=payload.portfolio_metrics,
        portfolio_name=payload.portfolio_name,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI portfolio analysis generated")


@router.post(
    "/market",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI macroeconomic & market condition analysis",
)
def run_market_ai(
    payload: MarketAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_market_conditions(
        settings,
        region=payload.region,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI market analysis generated")


@router.post(
    "/scenario",
    response_model=ApiResponse[DomainInsightResponse],
    summary="Generate AI interpretation of a hypothetical macro/portfolio scenario",
)
def run_scenario_ai(
    payload: ScenarioAIRequest,
    request: Request,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[DomainInsightResponse]:
    result = analyze_scenario(
        settings,
        scenario_payload=payload.scenario_payload,
        user_id=_resolve_user_or_limit_anon(current_user, request),
    )
    return ApiResponse(data=result, message="AI scenario analysis generated")


@router.post(
    "/chat",
    response_model=ApiResponse[ResearchChatResponse],
    summary="Ask the grounded AI financial research assistant (user-scoped history)",
)
def run_research_chat(
    payload: ResearchChatRequest,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[ResearchChatResponse]:
    result = ask_research_assistant(
        settings,
        current_user,
        question=payload.question,
        symbol=payload.symbol,
        exchange=payload.exchange,
        conversation_id=payload.conversation_id,
    )
    return ApiResponse(data=result, message="AI research response generated")


@router.get(
    "/usage",
    response_model=ApiResponse[Dict[str, Any]],
    summary="Inspect authenticated user's AI token usage and quota",
)
def get_ai_usage(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[Dict[str, Any]]:
    client = get_user_supabase_client(settings, current_user.access_token)
    repo = BaseRepository(client, "ai_usage_logs", {"created_at"})
    rows, total_calls = repo.list(
        pagination=PaginationParams(page=1, page_size=200),
        filters={"user_id": current_user.id},
    )
    today_prefix = datetime.now(timezone.utc).date().isoformat()
    today_tokens = 0
    total_tokens = 0
    total_cost = 0.0
    for row in rows:
        tokens = int(row.get("total_tokens") or 0)
        total_tokens += tokens
        total_cost += float(row.get("estimated_cost_usd") or 0.0)
        created_at = str(row.get("created_at") or "")
        if created_at.startswith(today_prefix):
            today_tokens += tokens
    return ApiResponse(
        data={
            "provider": settings.AI_PROVIDER,
            "model": settings.active_ai_model,
            "total_calls": total_calls,
            "total_tokens": total_tokens,
            "today_tokens": today_tokens,
            "daily_quota_tokens": DAILY_TOKEN_QUOTA_PER_USER,
            "remaining_daily_tokens": max(0, DAILY_TOKEN_QUOTA_PER_USER - today_tokens),
            "rate_limit_per_minute": MAX_REQUESTS_PER_MINUTE,
            "estimated_cost_usd": round(total_cost, 6),
        },
        message="AI usage metrics retrieved",
    )


@router.get(
    "/conversations",
    response_model=PaginatedResponse[AIConversationResponse],
    summary="List authenticated user's AI conversations",
)
def list_conversations(
    pagination: PaginationParams = Depends(get_pagination_params),
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[AIConversationResponse]:
    svc = UserOwnedDomainService(
        settings, current_user, "ai_conversations", {"created_at", "updated_at"}
    )
    rows, total = svc.list_own(pagination)
    return build_paginated_response(
        [AIConversationResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "/conversations",
    response_model=ApiResponse[AIConversationResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create an AI research conversation",
)
def create_conversation(
    payload: AIConversationCreate,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AIConversationResponse]:
    svc = UserOwnedDomainService(settings, current_user, "ai_conversations")
    created = svc.create_own(payload.model_dump(exclude_none=True))
    return ApiResponse(
        data=AIConversationResponse(**created), message="AI conversation created"
    )


@router.delete(
    "/conversations/{conversation_id}",
    response_model=ApiResponse[dict[str, str]],
    summary="Delete an AI conversation",
)
def delete_conversation(
    conversation_id: str,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, str]]:
    svc = UserOwnedDomainService(settings, current_user, "ai_conversations")
    svc.delete_own(conversation_id)
    return ApiResponse(data={"id": conversation_id}, message="Conversation deleted")


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=PaginatedResponse[AIMessageResponse],
    summary="List messages in an AI conversation",
)
def list_messages(
    conversation_id: str,
    pagination: PaginationParams = Depends(get_pagination_params),
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[AIMessageResponse]:
    svc = UserOwnedDomainService(settings, current_user, "ai_conversations")
    svc.get_own(conversation_id)
    client = get_user_supabase_client(settings, current_user.access_token)
    msg_repo = BaseRepository(client, "ai_messages", {"created_at"})
    rows, total = msg_repo.list(pagination=pagination, filters={"conversation_id": conversation_id})
    return build_paginated_response(
        [AIMessageResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=ApiResponse[AIMessageResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Append a message to an AI conversation",
)
def add_message(
    conversation_id: str,
    payload: AIMessageCreate,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AIMessageResponse]:
    svc = UserOwnedDomainService(settings, current_user, "ai_conversations")
    svc.get_own(conversation_id)
    client = get_user_supabase_client(settings, current_user.access_token)
    msg_repo = BaseRepository(client, "ai_messages", {"created_at"})
    data = payload.model_dump()
    data["conversation_id"] = conversation_id
    created = msg_repo.create(data)
    return ApiResponse(data=AIMessageResponse(**created), message="Message stored")
