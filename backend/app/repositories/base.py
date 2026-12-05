"""Reusable repository layer for Supabase PostgREST CRUD, filtering, pagination, and ownership checks."""

from typing import Any, Dict, List, Optional, Tuple

from postgrest.exceptions import APIError
from supabase import Client

from app.core.exceptions import (
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.utils.pagination import PaginationParams


class BaseRepository:
    """Generic repository encapsulating parameterized database operations on a single table."""

    def __init__(
        self,
        client: Client,
        table_name: str,
        allowed_sort_columns: Optional[set[str]] = None,
    ) -> None:
        self.client = client
        self.table_name = table_name
        self.allowed_sort_columns = allowed_sort_columns or {"created_at"}

    def _safe_sort_column(self, sort_by: str) -> str:
        if sort_by in self.allowed_sort_columns:
            return sort_by
        return next(iter(self.allowed_sort_columns))

    def create(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Insert a record and return the created row."""
        try:
            response = self.client.table(self.table_name).insert(payload).execute()
        except APIError as exc:
            if exc.code == "23505":
                raise ConflictException(f"Duplicate record in {self.table_name}") from exc
            if exc.code == "42501":
                raise ForbiddenException("Permission denied by database security policy") from exc
            raise

        rows = response.data or []
        if not rows:
            raise NotFoundException(f"Failed to retrieve created record in {self.table_name}")
        return rows[0]

    def get_by_id(
        self,
        record_id: str,
        id_column: str = "id",
    ) -> Dict[str, Any]:
        """Fetch a single record by primary/unique identifier or raise 404."""
        response = (
            self.client.table(self.table_name)
            .select("*")
            .eq(id_column, record_id)
            .limit(1)
            .execute()
        )
        rows = response.data or []
        if not rows:
            raise NotFoundException(f"Record '{record_id}' not found in {self.table_name}")
        return rows[0]

    def verify_ownership(
        self,
        record_id: str,
        user_id: str,
        owner_column: str = "user_id",
        id_column: str = "id",
    ) -> Dict[str, Any]:
        """Fetch record and explicitly verify ownership matches the authenticated user."""
        record = self.get_by_id(record_id, id_column=id_column)
        if str(record.get(owner_column)) != str(user_id):
            raise ForbiddenException("You do not have permission to access this resource")
        return record

    def list(
        self,
        pagination: PaginationParams,
        filters: Optional[Dict[str, Any]] = None,
        ilike_filters: Optional[Dict[str, str]] = None,
    ) -> Tuple[List[Dict[str, Any]], int]:
        """List records with exact-match filters, case-insensitive search, sorting, and pagination."""
        query = self.client.table(self.table_name).select("*", count="exact")

        if filters:
            for col, val in filters.items():
                if val is not None:
                    query = query.eq(col, val)

        if ilike_filters:
            for col, term in ilike_filters.items():
                if term:
                    query = query.ilike(col, f"%{term}%")

        sort_col = self._safe_sort_column(pagination.sort_by)
        desc = pagination.sort_order == "desc"
        offset = (pagination.page - 1) * pagination.page_size
        end = offset + pagination.page_size - 1

        response = query.order(sort_col, desc=desc).range(offset, end).execute()
        rows = response.data or []
        total = response.count if response.count is not None else len(rows)
        return rows, total

    def update(
        self,
        record_id: str,
        payload: Dict[str, Any],
        id_column: str = "id",
        owner_id: Optional[str] = None,
        owner_column: str = "user_id",
    ) -> Dict[str, Any]:
        """Update a record after optional ownership verification."""
        if owner_id is not None:
            self.verify_ownership(record_id, owner_id, owner_column=owner_column, id_column=id_column)
        else:
            self.get_by_id(record_id, id_column=id_column)

        clean_payload = {k: v for k, v in payload.items() if v is not None}
        if not clean_payload:
            return self.get_by_id(record_id, id_column=id_column)

        try:
            response = (
                self.client.table(self.table_name)
                .update(clean_payload)
                .eq(id_column, record_id)
                .execute()
            )
        except APIError as exc:
            if exc.code == "42501":
                raise ForbiddenException("Permission denied by database security policy") from exc
            raise

        rows = response.data or []
        if not rows:
            raise NotFoundException(f"Record '{record_id}' not found in {self.table_name}")
        return rows[0]

    def delete(
        self,
        record_id: str,
        id_column: str = "id",
        owner_id: Optional[str] = None,
        owner_column: str = "user_id",
    ) -> None:
        """Delete a record after optional ownership verification."""
        if owner_id is not None:
            self.verify_ownership(record_id, owner_id, owner_column=owner_column, id_column=id_column)
        else:
            self.get_by_id(record_id, id_column=id_column)

        try:
            self.client.table(self.table_name).delete().eq(id_column, record_id).execute()
        except APIError as exc:
            if exc.code == "42501":
                raise ForbiddenException("Permission denied by database security policy") from exc
            raise
