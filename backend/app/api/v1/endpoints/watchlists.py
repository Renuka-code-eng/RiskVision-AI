"""Watchlist and tracked security CRUD endpoints."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.watchlists import (
    WatchlistCreate,
    WatchlistItemCreate,
    WatchlistItemResponse,
    WatchlistResponse,
    WatchlistUpdate,
)
from app.services.watchlist_service import WatchlistService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/watchlists", tags=["Watchlists"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> WatchlistService:
    return WatchlistService(settings=settings, current_user=current_user)


@router.get("", response_model=PaginatedResponse[WatchlistResponse], summary="List watchlists")
def list_watchlists(
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: WatchlistService = Depends(_service),
) -> PaginatedResponse[WatchlistResponse]:
    rows, total = svc.list_watchlists(pagination)
    return build_paginated_response(
        [WatchlistResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[WatchlistResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create watchlist",
)
def create_watchlist(
    payload: WatchlistCreate,
    svc: WatchlistService = Depends(_service),
) -> ApiResponse[WatchlistResponse]:
    return ApiResponse(data=WatchlistResponse(**svc.create_watchlist(payload)), message="Watchlist created")


@router.get("/{watchlist_id}", response_model=ApiResponse[WatchlistResponse], summary="Get watchlist")
def get_watchlist(watchlist_id: str, svc: WatchlistService = Depends(_service)) -> ApiResponse[WatchlistResponse]:
    return ApiResponse(data=WatchlistResponse(**svc.get_watchlist(watchlist_id)))


@router.patch("/{watchlist_id}", response_model=ApiResponse[WatchlistResponse], summary="Update watchlist")
def update_watchlist(
    watchlist_id: str,
    payload: WatchlistUpdate,
    svc: WatchlistService = Depends(_service),
) -> ApiResponse[WatchlistResponse]:
    return ApiResponse(
        data=WatchlistResponse(**svc.update_watchlist(watchlist_id, payload)),
        message="Watchlist updated",
    )


@router.delete("/{watchlist_id}", response_model=ApiResponse[dict[str, str]], summary="Delete watchlist")
def delete_watchlist(
    watchlist_id: str, svc: WatchlistService = Depends(_service)
) -> ApiResponse[dict[str, str]]:
    svc.delete_watchlist(watchlist_id)
    return ApiResponse(data={"id": watchlist_id}, message="Watchlist deleted")


@router.get(
    "/{watchlist_id}/items",
    response_model=PaginatedResponse[WatchlistItemResponse],
    summary="List watchlist items",
)
def list_watchlist_items(
    watchlist_id: str,
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: WatchlistService = Depends(_service),
) -> PaginatedResponse[WatchlistItemResponse]:
    rows, total = svc.list_items(watchlist_id, pagination)
    return build_paginated_response(
        [WatchlistItemResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "/{watchlist_id}/items",
    response_model=ApiResponse[WatchlistItemResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Add symbol to watchlist",
)
def add_watchlist_item(
    watchlist_id: str,
    payload: WatchlistItemCreate,
    svc: WatchlistService = Depends(_service),
) -> ApiResponse[WatchlistItemResponse]:
    return ApiResponse(
        data=WatchlistItemResponse(**svc.add_item(watchlist_id, payload)),
        message="Symbol added to watchlist",
    )


@router.delete(
    "/{watchlist_id}/items/{item_id}",
    response_model=ApiResponse[dict[str, str]],
    summary="Remove symbol from watchlist",
)
def delete_watchlist_item(
    watchlist_id: str,
    item_id: str,
    svc: WatchlistService = Depends(_service),
) -> ApiResponse[dict[str, str]]:
    svc.delete_item(watchlist_id, item_id)
    return ApiResponse(data={"id": item_id}, message="Watchlist item removed")
