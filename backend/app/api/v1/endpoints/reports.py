"""Risk reports CRUD endpoints."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.domain import RiskReportCreate, RiskReportResponse, RiskReportUpdate
from app.services.domain_service import UserOwnedDomainService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> UserOwnedDomainService:
    return UserOwnedDomainService(settings, current_user, "risk_reports", {"created_at", "title"})


@router.get("", response_model=PaginatedResponse[RiskReportResponse], summary="List risk reports")
def list_reports(
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: UserOwnedDomainService = Depends(_service),
) -> PaginatedResponse[RiskReportResponse]:
    rows, total = svc.list_own(pagination)
    return build_paginated_response(
        [RiskReportResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[RiskReportResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create risk report",
)
def create_report(
    payload: RiskReportCreate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[RiskReportResponse]:
    created = svc.create_own(payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=RiskReportResponse(**created), message="Report created")


@router.get("/{report_id}", response_model=ApiResponse[RiskReportResponse], summary="Get risk report")
def get_report(report_id: str, svc: UserOwnedDomainService = Depends(_service)) -> ApiResponse[RiskReportResponse]:
    return ApiResponse(data=RiskReportResponse(**svc.get_own(report_id)))


@router.patch("/{report_id}", response_model=ApiResponse[RiskReportResponse], summary="Update risk report")
def update_report(
    report_id: str,
    payload: RiskReportUpdate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[RiskReportResponse]:
    updated = svc.update_own(report_id, payload.model_dump(exclude_none=True))
    return ApiResponse(data=RiskReportResponse(**updated), message="Report updated")


@router.delete("/{report_id}", response_model=ApiResponse[dict[str, str]], summary="Delete risk report")
def delete_report(
    report_id: str, svc: UserOwnedDomainService = Depends(_service)
) -> ApiResponse[dict[str, str]]:
    svc.delete_own(report_id)
    return ApiResponse(data={"id": report_id}, message="Report deleted")
