"""Watchlist and watchlist items service with ownership verification."""

from typing import Any, Dict, List, Tuple

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import get_user_supabase_client
from app.repositories.base import BaseRepository
from app.schemas.watchlists import (
    WatchlistCreate,
    WatchlistItemCreate,
    WatchlistUpdate,
)
from app.utils.pagination import PaginationParams


class WatchlistService:
    """Manages user-owned watchlists and tracked symbols."""

    def __init__(self, settings: Settings, current_user: AuthenticatedUser) -> None:
        self.user_id = current_user.id
        client = get_user_supabase_client(settings, current_user.access_token)
        self.watchlists = BaseRepository(client, "watchlists", {"created_at", "updated_at", "name"})
        self.items = BaseRepository(client, "watchlist_items", {"created_at", "symbol"})

    def list_watchlists(self, pagination: PaginationParams) -> Tuple[List[Dict[str, Any]], int]:
        return self.watchlists.list(pagination=pagination, filters={"user_id": self.user_id})

    def create_watchlist(self, payload: WatchlistCreate) -> Dict[str, Any]:
        data = payload.model_dump()
        data["user_id"] = self.user_id
        return self.watchlists.create(data)

    def get_watchlist(self, watchlist_id: str) -> Dict[str, Any]:
        return self.watchlists.verify_ownership(watchlist_id, self.user_id)

    def update_watchlist(self, watchlist_id: str, payload: WatchlistUpdate) -> Dict[str, Any]:
        return self.watchlists.update(
            watchlist_id,
            payload.model_dump(exclude_none=True),
            owner_id=self.user_id,
        )

    def delete_watchlist(self, watchlist_id: str) -> None:
        self.watchlists.delete(watchlist_id, owner_id=self.user_id)

    def list_items(
        self, watchlist_id: str, pagination: PaginationParams
    ) -> Tuple[List[Dict[str, Any]], int]:
        self.watchlists.verify_ownership(watchlist_id, self.user_id)
        return self.items.list(pagination=pagination, filters={"watchlist_id": watchlist_id})

    def add_item(self, watchlist_id: str, payload: WatchlistItemCreate) -> Dict[str, Any]:
        self.watchlists.verify_ownership(watchlist_id, self.user_id)
        data = payload.model_dump(mode="json", exclude_none=True)
        data["watchlist_id"] = watchlist_id
        return self.items.create(data)

    def delete_item(self, watchlist_id: str, item_id: str) -> None:
        self.watchlists.verify_ownership(watchlist_id, self.user_id)
        self.items.verify_ownership(item_id, watchlist_id, owner_column="watchlist_id")
        self.items.delete(item_id)
