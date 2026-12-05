"""Portfolio, holdings, and transactions CRUD endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.portfolios import (
    HoldingCreate,
    HoldingResponse,
    HoldingUpdate,
    PortfolioCreate,
    PortfolioResponse,
    PortfolioUpdate,
    TransactionCreate,
    TransactionResponse,
)
from app.services.portfolio_service import PortfolioService
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/portfolios", tags=["Portfolios"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> PortfolioService:
    return PortfolioService(settings=settings, current_user=current_user)


@router.get(
    "",
    response_model=PaginatedResponse[PortfolioResponse],
    summary="List authenticated user's portfolios",
)
def list_portfolios(
    search: Optional[str] = Query(default=None, description="Filter portfolios by name"),
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: PortfolioService = Depends(_service),
) -> PaginatedResponse[PortfolioResponse]:
    rows, total = svc.list_portfolios(pagination=pagination, search=search)
    return build_paginated_response(
        [PortfolioResponse(**row) for row in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[PortfolioResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create a new portfolio",
)
def create_portfolio(
    payload: PortfolioCreate,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[PortfolioResponse]:
    created = svc.create_portfolio(payload)
    return ApiResponse(data=PortfolioResponse(**created), message="Portfolio created")


@router.get(
    "/{portfolio_id}",
    response_model=ApiResponse[PortfolioResponse],
    summary="Get a specific portfolio",
)
def get_portfolio(
    portfolio_id: str,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[PortfolioResponse]:
    row = svc.get_portfolio(portfolio_id)
    return ApiResponse(data=PortfolioResponse(**row))


@router.patch(
    "/{portfolio_id}",
    response_model=ApiResponse[PortfolioResponse],
    summary="Update a portfolio",
)
def update_portfolio(
    portfolio_id: str,
    payload: PortfolioUpdate,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[PortfolioResponse]:
    updated = svc.update_portfolio(portfolio_id, payload)
    return ApiResponse(data=PortfolioResponse(**updated), message="Portfolio updated")


@router.delete(
    "/{portfolio_id}",
    response_model=ApiResponse[dict[str, str]],
    summary="Delete a portfolio",
)
def delete_portfolio(
    portfolio_id: str,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[dict[str, str]]:
    svc.delete_portfolio(portfolio_id)
    return ApiResponse(data={"id": portfolio_id}, message="Portfolio deleted")


@router.get(
    "/{portfolio_id}/holdings",
    response_model=PaginatedResponse[HoldingResponse],
    summary="List holdings in a portfolio",
)
def list_holdings(
    portfolio_id: str,
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: PortfolioService = Depends(_service),
) -> PaginatedResponse[HoldingResponse]:
    rows, total = svc.list_holdings(portfolio_id=portfolio_id, pagination=pagination)
    return build_paginated_response(
        [HoldingResponse(**row) for row in rows], total=total, pagination=pagination
    )


@router.post(
    "/{portfolio_id}/holdings",
    response_model=ApiResponse[HoldingResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Add holding to a portfolio",
)
def add_holding(
    portfolio_id: str,
    payload: HoldingCreate,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[HoldingResponse]:
    created = svc.add_holding(portfolio_id, payload)
    return ApiResponse(data=HoldingResponse(**created), message="Holding added")


@router.patch(
    "/{portfolio_id}/holdings/{holding_id}",
    response_model=ApiResponse[HoldingResponse],
    summary="Update a portfolio holding",
)
def update_holding(
    portfolio_id: str,
    holding_id: str,
    payload: HoldingUpdate,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[HoldingResponse]:
    updated = svc.update_holding(portfolio_id, holding_id, payload)
    return ApiResponse(data=HoldingResponse(**updated), message="Holding updated")


@router.delete(
    "/{portfolio_id}/holdings/{holding_id}",
    response_model=ApiResponse[dict[str, str]],
    summary="Remove a holding from a portfolio",
)
def delete_holding(
    portfolio_id: str,
    holding_id: str,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[dict[str, str]]:
    svc.delete_holding(portfolio_id, holding_id)
    return ApiResponse(data={"id": holding_id}, message="Holding removed")


@router.get(
    "/{portfolio_id}/transactions",
    response_model=PaginatedResponse[TransactionResponse],
    summary="List transactions for a portfolio",
)
def list_transactions(
    portfolio_id: str,
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: PortfolioService = Depends(_service),
) -> PaginatedResponse[TransactionResponse]:
    rows, total = svc.list_transactions(portfolio_id=portfolio_id, pagination=pagination)
    return build_paginated_response(
        [TransactionResponse(**row) for row in rows], total=total, pagination=pagination
    )


@router.post(
    "/{portfolio_id}/transactions",
    response_model=ApiResponse[TransactionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Record a portfolio transaction",
)
def add_transaction(
    portfolio_id: str,
    payload: TransactionCreate,
    svc: PortfolioService = Depends(_service),
) -> ApiResponse[TransactionResponse]:
    created = svc.add_transaction(portfolio_id, payload)
    return ApiResponse(data=TransactionResponse(**created), message="Transaction recorded")
