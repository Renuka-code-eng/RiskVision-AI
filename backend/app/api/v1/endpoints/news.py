"""Financial and global news endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.schemas.common import ApiResponse
from app.schemas.domain import NewsArticleResponse
from app.services.domain_service import PublicReferenceService
from app.services.intelligence_service import get_news_feed
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/news", tags=["News Intelligence"])


@router.get(
    "/articles",
    response_model=PaginatedResponse[NewsArticleResponse],
    summary="List source-attributed news articles",
)
def list_news_articles(
    category: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[NewsArticleResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "news_articles",
        pagination=pagination,
        allowed_sorts={"created_at", "published_at", "category"},
        filters={"category": category, "country": country},
        ilike_filters={"title": search} if search else None,
    )
    return build_paginated_response(
        [NewsArticleResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/feed",
    summary="Fetch normalized news feed with multi-filter support and data freshness metadata",
)
def read_normalized_news_feed(
    q: Optional[str] = Query(default=None, description="Keyword search"),
    category: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    company: Optional[str] = Query(default=None),
    sector: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_news_feed(
        settings=settings,
        query=q,
        category=category,
        country=country,
        company=company,
        sector=sector,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
    )
    return {"success": True, **data}


@router.get(
    "/articles/{article_id}",
    response_model=ApiResponse[NewsArticleResponse],
    summary="Get news article details",
)
def get_news_article(
    article_id: str,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[NewsArticleResponse]:
    svc = PublicReferenceService(settings)
    return ApiResponse(data=NewsArticleResponse(**svc.get_record("news_articles", article_id)))
