"""Shared domain services for market, risk, news, events, AI, scenarios, reports, and alerts."""

from typing import Any, Dict, List, Optional, Tuple

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import get_anon_supabase_client, get_user_supabase_client
from app.repositories.base import BaseRepository
from app.utils.pagination import PaginationParams


class PublicReferenceService:
    """Read-only service for public market, news, and global event tables."""

    def __init__(self, settings: Settings) -> None:
        self.client = get_anon_supabase_client(settings)

    def list_table(
        self,
        table_name: str,
        pagination: PaginationParams,
        allowed_sorts: set[str],
        filters: Optional[Dict[str, Any]] = None,
        ilike_filters: Optional[Dict[str, str]] = None,
    ) -> Tuple[List[Dict[str, Any]], int]:
        repo = BaseRepository(self.client, table_name, allowed_sorts)
        return repo.list(pagination=pagination, filters=filters, ilike_filters=ilike_filters)

    def get_record(self, table_name: str, record_id: str) -> Dict[str, Any]:
        repo = BaseRepository(self.client, table_name)
        return repo.get_by_id(record_id)


class UserOwnedDomainService:
    """Reusable user-scoped CRUD service for scenarios, reports, alerts, AI, and risk records."""

    def __init__(
        self,
        settings: Settings,
        current_user: AuthenticatedUser,
        table_name: str,
        allowed_sorts: Optional[set[str]] = None,
    ) -> None:
        self.user_id = current_user.id
        self.client = get_user_supabase_client(settings, current_user.access_token)
        self.repo = BaseRepository(self.client, table_name, allowed_sorts or {"created_at"})

    def list_own(
        self,
        pagination: PaginationParams,
        extra_filters: Optional[Dict[str, Any]] = None,
    ) -> Tuple[List[Dict[str, Any]], int]:
        filters = {"user_id": self.user_id}
        if extra_filters:
            filters.update(extra_filters)
        return self.repo.list(pagination=pagination, filters=filters)

    def list_visible(
        self,
        pagination: PaginationParams,
        filters: Optional[Dict[str, Any]] = None,
    ) -> Tuple[List[Dict[str, Any]], int]:
        """List records visible to the authenticated user under RLS (e.g. templates + own)."""
        return self.repo.list(pagination=pagination, filters=filters)

    def create_own(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        data = dict(payload)
        data["user_id"] = self.user_id
        return self.repo.create(data)

    def get_own(self, record_id: str) -> Dict[str, Any]:
        return self.repo.verify_ownership(record_id, self.user_id)

    def update_own(self, record_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        return self.repo.update(record_id, payload, owner_id=self.user_id)

    def delete_own(self, record_id: str) -> None:
        self.repo.delete(record_id, owner_id=self.user_id)
