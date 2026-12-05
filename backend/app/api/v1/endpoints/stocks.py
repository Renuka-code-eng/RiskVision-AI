"""Companies and stock symbols endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.schemas.common import ApiResponse
from app.schemas.domain import CompanyResponse, StockSymbolResponse
from app.services.domain_service import PublicReferenceService
from app.services.intelligence_service import get_stock_calculated_analytics
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/stocks", tags=["Stocks"])


@router.get(
    "/companies",
    response_model=PaginatedResponse[CompanyResponse],
    summary="List tracked companies",
)
def list_companies(
    sector: Optional[str] = Query(default=None, description="Filter by sector"),
    country: Optional[str] = Query(default=None, description="Filter by country"),
    search: Optional[str] = Query(default=None, description="Search by company name"),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[CompanyResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "companies",
        pagination=pagination,
        allowed_sorts={"created_at", "name", "sector", "country"},
        filters={"sector": sector, "country": country},
        ilike_filters={"name": search} if search else None,
    )
    return build_paginated_response(
        [CompanyResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/symbols",
    response_model=PaginatedResponse[StockSymbolResponse],
    summary="Search stock symbols",
)
def list_stock_symbols(
    exchange: Optional[str] = Query(default=None, description="Filter by exchange (NSE, BSE, NASDAQ)"),
    search: Optional[str] = Query(default=None, description="Search ticker symbol"),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[StockSymbolResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "stock_symbols",
        pagination=pagination,
        allowed_sorts={"created_at", "symbol", "exchange"},
        filters={"exchange": exchange},
        ilike_filters={"symbol": search} if search else None,
    )
    return build_paginated_response(
        [StockSymbolResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/{symbol}/analytics",
    summary="Fetch market price bars and compute Phase 4 quantitative stock analytics on backend",
)
def read_stock_analytics(
    symbol: str,
    exchange: str = Query(default="NSE"),
    period: str = Query(default="3M"),
    benchmark: str = Query(default="NIFTY50"),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_stock_calculated_analytics(
        settings=settings,
        symbol=symbol,
        exchange=exchange,
        period=period,
        benchmark_symbol=benchmark,
    )
    return {"success": True, "data": data}


@router.get(
    "/companies/{company_id}",
    response_model=ApiResponse[CompanyResponse],
    summary="Get company details",
)
def get_company(
    company_id: str,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[CompanyResponse]:
    svc = PublicReferenceService(settings)
    return ApiResponse(data=CompanyResponse(**svc.get_record("companies", company_id)))
