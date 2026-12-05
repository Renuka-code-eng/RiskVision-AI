"""Scenario analysis CRUD endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.domain import ScenarioCreate, ScenarioResponse, ScenarioUpdate
from app.services.domain_service import UserOwnedDomainService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/scenarios", tags=["Scenarios"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> UserOwnedDomainService:
    return UserOwnedDomainService(settings, current_user, "scenarios", {"created_at", "name"})


@router.get("", response_model=PaginatedResponse[ScenarioResponse], summary="List scenarios")
def list_scenarios(
    scenario_type: Optional[str] = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: UserOwnedDomainService = Depends(_service),
) -> PaginatedResponse[ScenarioResponse]:
    rows, total = svc.list_visible(
        pagination, filters={"scenario_type": scenario_type} if scenario_type else None
    )
    return build_paginated_response(
        [ScenarioResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[ScenarioResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create scenario",
)
def create_scenario(
    payload: ScenarioCreate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[ScenarioResponse]:
    created = svc.create_own(payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=ScenarioResponse(**created), message="Scenario created")


@router.get("/{scenario_id}", response_model=ApiResponse[ScenarioResponse], summary="Get scenario")
def get_scenario(scenario_id: str, svc: UserOwnedDomainService = Depends(_service)) -> ApiResponse[ScenarioResponse]:
    return ApiResponse(data=ScenarioResponse(**svc.get_own(scenario_id)))


@router.patch("/{scenario_id}", response_model=ApiResponse[ScenarioResponse], summary="Update scenario")
def update_scenario(
    scenario_id: str,
    payload: ScenarioUpdate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[ScenarioResponse]:
    updated = svc.update_own(scenario_id, payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=ScenarioResponse(**updated), message="Scenario updated")


@router.delete("/{scenario_id}", response_model=ApiResponse[dict[str, str]], summary="Delete scenario")
def delete_scenario(
    scenario_id: str, svc: UserOwnedDomainService = Depends(_service)
) -> ApiResponse[dict[str, str]]:
    svc.delete_own(scenario_id)
    return ApiResponse(data={"id": scenario_id}, message="Scenario deleted")
