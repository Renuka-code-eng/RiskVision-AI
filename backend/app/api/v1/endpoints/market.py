"""Market overview and economic indicators endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.schemas.domain import EconomicIndicatorResponse, MarketIndexResponse
from app.services.domain_service import PublicReferenceService
from app.services.intelligence_service import get_macro_indicators_feed
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/market", tags=["Market Intelligence"])


@router.get(
    "/indices",
    response_model=PaginatedResponse[MarketIndexResponse],
    summary="List market indices",
)
def list_market_indices(
    region: Optional[str] = Query(default=None, description="Filter by region (IN, US, GLOBAL)"),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[MarketIndexResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "market_indices",
        pagination=pagination,
        allowed_sorts={"created_at", "symbol", "name", "region"},
        filters={"region": region} if region else None,
    )
    return build_paginated_response(
        [MarketIndexResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/indicators",
    response_model=PaginatedResponse[EconomicIndicatorResponse],
    summary="List macroeconomic indicators",
)
def list_economic_indicators(
    country: Optional[str] = Query(default=None, description="Filter by country"),
    category: Optional[str] = Query(default=None, description="Filter by indicator category"),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[EconomicIndicatorResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "economic_indicators",
        pagination=pagination,
        allowed_sorts={"created_at", "observation_date", "country"},
        filters={"country": country, "category": category},
    )
    return build_paginated_response(
        [EconomicIndicatorResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/macro-feed",
    summary="Fetch normalized macro indicators with data freshness metadata",
)
def read_macro_feed(
    country: str = Query(default="all"),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_macro_indicators_feed(settings=settings, country=country)
    return {"success": True, **data}
