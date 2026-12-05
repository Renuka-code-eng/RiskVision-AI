"""Alerts and alert history CRUD endpoints."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.domain import AlertCreate, AlertResponse, AlertUpdate
from app.services.domain_service import UserOwnedDomainService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/alerts", tags=["Alerts"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> UserOwnedDomainService:
    return UserOwnedDomainService(settings, current_user, "alerts", {"created_at", "severity"})


@router.get("", response_model=PaginatedResponse[AlertResponse], summary="List alert rules")
def list_alerts(
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: UserOwnedDomainService = Depends(_service),
) -> PaginatedResponse[AlertResponse]:
    rows, total = svc.list_own(pagination)
    return build_paginated_response(
        [AlertResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[AlertResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create alert rule",
)
def create_alert(
    payload: AlertCreate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[AlertResponse]:
    created = svc.create_own(payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=AlertResponse(**created), message="Alert rule created")


@router.get("/{alert_id}", response_model=ApiResponse[AlertResponse], summary="Get alert rule")
def get_alert(alert_id: str, svc: UserOwnedDomainService = Depends(_service)) -> ApiResponse[AlertResponse]:
    return ApiResponse(data=AlertResponse(**svc.get_own(alert_id)))


@router.patch("/{alert_id}", response_model=ApiResponse[AlertResponse], summary="Update alert rule")
def update_alert(
    alert_id: str,
    payload: AlertUpdate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[AlertResponse]:
    updated = svc.update_own(alert_id, payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=AlertResponse(**updated), message="Alert rule updated")


@router.delete("/{alert_id}", response_model=ApiResponse[dict[str, str]], summary="Delete alert rule")
def delete_alert(
    alert_id: str, svc: UserOwnedDomainService = Depends(_service)
) -> ApiResponse[dict[str, str]]:
    svc.delete_own(alert_id)
    return ApiResponse(data={"id": alert_id}, message="Alert rule deleted")
