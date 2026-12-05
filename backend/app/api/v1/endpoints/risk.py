"""Risk assessments and risk events endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.domain import (
    RiskAssessmentCreate,
    RiskAssessmentResponse,
    RiskEventResponse,
)
from app.services.domain_service import PublicReferenceService, UserOwnedDomainService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/risk", tags=["Risk Analytics"])


@router.get(
    "/assessments",
    response_model=PaginatedResponse[RiskAssessmentResponse],
    summary="List risk assessments visible to the authenticated user",
)
def list_risk_assessments(
    risk_domain: Optional[str] = Query(default=None, description="Filter by risk domain"),
    pagination: PaginationParams = Depends(get_pagination_params),
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[RiskAssessmentResponse]:
    svc = UserOwnedDomainService(
        settings,
        current_user,
        "risk_assessments",
        {"created_at", "assessed_at", "overall_score"},
    )
    rows, total = svc.list_visible(
        pagination=pagination,
        filters={"risk_domain": risk_domain} if risk_domain else None,
    )
    return build_paginated_response(
        [RiskAssessmentResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "/assessments",
    response_model=ApiResponse[RiskAssessmentResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create a user-owned risk assessment record",
)
def create_risk_assessment(
    payload: RiskAssessmentCreate,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[RiskAssessmentResponse]:
    svc = UserOwnedDomainService(settings, current_user, "risk_assessments")
    created = svc.create_own(payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=RiskAssessmentResponse(**created), message="Risk assessment saved")


@router.delete(
    "/assessments/{assessment_id}",
    response_model=ApiResponse[dict[str, str]],
    summary="Delete a user-owned risk assessment",
)
def delete_risk_assessment(
    assessment_id: str,
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, str]]:
    svc = UserOwnedDomainService(settings, current_user, "risk_assessments")
    svc.delete_own(assessment_id)
    return ApiResponse(data={"id": assessment_id}, message="Risk assessment deleted")


@router.get(
    "/events",
    response_model=PaginatedResponse[RiskEventResponse],
    summary="List public risk events",
)
def list_risk_events(
    risk_category: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    settings: Settings = Depends(get_settings),
) -> PaginatedResponse[RiskEventResponse]:
    svc = PublicReferenceService(settings)
    rows, total = svc.list_table(
        "risk_events",
        pagination=pagination,
        allowed_sorts={"created_at", "event_timestamp", "severity"},
        filters={"risk_category": risk_category, "severity": severity},
    )
    return build_paginated_response(
        [RiskEventResponse(**r) for r in rows], total=total, pagination=pagination
    )
