"""Portfolio, holdings, and transactions service with strict ownership verification."""

from typing import Any, Dict, List, Optional, Tuple

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import get_user_supabase_client
from app.repositories.base import BaseRepository
from app.schemas.portfolios import (
    HoldingCreate,
    HoldingUpdate,
    PortfolioCreate,
    PortfolioUpdate,
    TransactionCreate,
)
from app.utils.pagination import PaginationParams


class PortfolioService:
    """Business logic for user-owned portfolios, holdings, and transactions."""

    def __init__(self, settings: Settings, current_user: AuthenticatedUser) -> None:
        self.user_id = current_user.id
        client = get_user_supabase_client(settings, current_user.access_token)
        self.portfolios = BaseRepository(client, "portfolios", {"created_at", "updated_at", "name"})
        self.holdings = BaseRepository(
            client, "portfolio_holdings", {"created_at", "updated_at", "symbol"}
        )
        self.transactions = BaseRepository(
            client, "portfolio_transactions", {"created_at", "executed_at", "symbol"}
        )

    def list_portfolios(
        self, pagination: PaginationParams, search: Optional[str] = None
    ) -> Tuple[List[Dict[str, Any]], int]:
        return self.portfolios.list(
            pagination=pagination,
            filters={"user_id": self.user_id},
            ilike_filters={"name": search} if search else None,
        )

    def create_portfolio(self, payload: PortfolioCreate) -> Dict[str, Any]:
        data = payload.model_dump()
        data["user_id"] = self.user_id
        return self.portfolios.create(data)

    def get_portfolio(self, portfolio_id: str) -> Dict[str, Any]:
        return self.portfolios.verify_ownership(portfolio_id, self.user_id)

    def update_portfolio(self, portfolio_id: str, payload: PortfolioUpdate) -> Dict[str, Any]:
        return self.portfolios.update(
            portfolio_id,
            payload.model_dump(exclude_none=True),
            owner_id=self.user_id,
        )

    def delete_portfolio(self, portfolio_id: str) -> None:
        self.portfolios.delete(portfolio_id, owner_id=self.user_id)

    def list_holdings(
        self, portfolio_id: str, pagination: PaginationParams
    ) -> Tuple[List[Dict[str, Any]], int]:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        return self.holdings.list(pagination=pagination, filters={"portfolio_id": portfolio_id})

    def add_holding(self, portfolio_id: str, payload: HoldingCreate) -> Dict[str, Any]:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        data = payload.model_dump(mode="json")
        data["portfolio_id"] = portfolio_id
        return self.holdings.create(data)

    def update_holding(
        self, portfolio_id: str, holding_id: str, payload: HoldingUpdate
    ) -> Dict[str, Any]:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        holding = self.holdings.get_by_id(holding_id)
        if str(holding.get("portfolio_id")) != str(portfolio_id):
            self.portfolios.verify_ownership(str(holding.get("portfolio_id")), self.user_id)
        return self.holdings.update(holding_id, payload.model_dump(mode="json", exclude_none=True))

    def delete_holding(self, portfolio_id: str, holding_id: str) -> None:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        self.holdings.verify_ownership(
            holding_id, portfolio_id, owner_column="portfolio_id"
        )
        self.holdings.delete(holding_id)

    def list_transactions(
        self, portfolio_id: str, pagination: PaginationParams
    ) -> Tuple[List[Dict[str, Any]], int]:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        return self.transactions.list(pagination=pagination, filters={"portfolio_id": portfolio_id})

    def add_transaction(self, portfolio_id: str, payload: TransactionCreate) -> Dict[str, Any]:
        self.portfolios.verify_ownership(portfolio_id, self.user_id)
        data = payload.model_dump(mode="json", exclude_none=True)
        data["portfolio_id"] = portfolio_id
        return self.transactions.create(data)
