"""Global events and country risk endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.schemas.domain import CountryRiskResponse, GlobalEventResponse
from app.services.domain_service import PublicReferenceService
from app.services.intelligence_service import get_country_risks_feed, get_events_feed
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/events", tags=["Global Events"])


@router.get(
    "/global",
    response_model=PaginatedResponse[GlobalEventResponse],
    summary="List global political, geopolitical, and climate events",
)
def list_global_events(
    event_type: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[GlobalEventResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "global_events",
        pagination=pagination,
        allowed_sorts={"created_at", "event_timestamp", "severity"},
        filters={"event_type": event_type, "country": country, "severity": severity},
    )
    return build_paginated_response(
        [GlobalEventResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.get(
    "/feed",
    summary="Fetch normalized global, political, geopolitical, and climate events",
)
def read_events_feed(
    event_type: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    sector: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    data = get_events_feed(
        settings=settings,
        event_type=event_type,
        country=country,
        sector=sector,
        verification_status=verification_status,
    )
    return {"success": True, **data}


@router.get(
    "/country-risk-feed",
    summary="Fetch normalized country risk assessments with freshness metadata",
)
def read_country_risks_feed(settings: Settings = Depends(get_settings)) -> dict:
    data = get_country_risks_feed(settings=settings)
    return {"success": True, **data}


@router.get(
    "/countries",
    response_model=PaginatedResponse[CountryRiskResponse],
    summary="List country risk assessments",
)
def list_country_risks(
    region: Optional[str] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[CountryRiskResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "country_risk_assessments",
        pagination=pagination,
        allowed_sorts={"created_at", "composite_risk_score", "country_name"},
        filters={"region": region},
    )
    return build_paginated_response(
        [CountryRiskResponse(**r) for r in rows], total=total, pagination=pagination
    )
