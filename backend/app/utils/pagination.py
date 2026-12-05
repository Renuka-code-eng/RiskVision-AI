"""Pagination, sorting, and query helper utilities."""

import math
from typing import Generic, List, Literal, TypeVar

from fastapi import Query
from pydantic import BaseModel

T = TypeVar("T")


class PaginationParams(BaseModel):
    """Standard query parameters for paginated, sorted list endpoints."""

    page: int = 1
    page_size: int = 20
    sort_by: str = "created_at"
    sort_order: Literal["asc", "desc"] = "desc"


def get_pagination_params(
    page: int = Query(1, ge=1, description="1-based page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page (1-100)"),
    sort_by: str = Query("created_at", description="Column name to sort by"),
    sort_order: Literal["asc", "desc"] = Query("desc", description="Sort direction"),
) -> PaginationParams:
    """FastAPI dependency returning validated pagination and sorting parameters."""
    return PaginationParams(
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )


class PaginatedMeta(BaseModel):
    """Pagination metadata block."""

    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedResponse(BaseModel, Generic[T]):
    """Standard paginated response envelope."""

    success: bool = True
    items: List[T]
    meta: PaginatedMeta


def build_paginated_response(
    items: List[T],
    total: int,
    pagination: PaginationParams,
) -> PaginatedResponse[T]:
    """Construct a PaginatedResponse from query results."""
    total_pages = max(1, math.ceil(total / pagination.page_size)) if total > 0 else 1
    return PaginatedResponse(
        items=items,
        meta=PaginatedMeta(
            total=total,
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
        ),
    )
