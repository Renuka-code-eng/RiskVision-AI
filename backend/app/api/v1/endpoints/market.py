"""Market overview and economic indicators endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.schemas.domain import EconomicIndicatorResponse, MarketIndexResponse
from app.services.domain_service import PublicReferenceService
from app.services.intelligence_service import get_macro_indicators_feed
from app.services.market_data import (
    get_dashboard_market_summary,
    get_historical_fluctuations_and_performance,
    get_market_overview_data,
    get_supported_market_symbols,
)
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


@router.get(
    "/dashboard-summary",
    summary="Fetch genuine benchmark indices, equity movers, and historical index curve for Dashboard",
)
def read_dashboard_summary(
    period: str = Query(default="6M"),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_dashboard_market_summary(settings=settings, chart_period=period)
    return {"success": True, "data": data}


@router.get(
    "/overview",
    summary="Fetch genuine Indian and international market indices with attribution and timestamps",
)
def read_market_overview(
    region: Optional[str] = Query(default="ALL"),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_market_overview_data(settings=settings, region=region)
    return {"success": True, "data": data}


@router.get(
    "/history",
    summary="Fetch historical OHLCV bars, fluctuation metrics, and multi-horizon performance summary",
)
def read_market_history(
    symbol: str = Query(default="NIFTY50"),
    exchange: str = Query(default="NSE"),
    period: str = Query(default="3M"),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_historical_fluctuations_and_performance(
        settings=settings, symbol=symbol, exchange=exchange, period=period
    )
    return {"success": True, "data": data}


@router.get(
    "/symbols",
    summary="List supported Indian and international indices and stocks",
)
def read_supported_symbols(settings: Settings = Depends(get_settings)) -> dict:
    return {"success": True, "data": get_supported_market_symbols(settings)}
