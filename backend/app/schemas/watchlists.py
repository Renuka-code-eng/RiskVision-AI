"""Watchlist and watchlist item schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field


class WatchlistCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    is_default: bool = False


class WatchlistUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    is_default: Optional[bool] = None


class WatchlistResponse(BaseModel):
    id: str
    user_id: str
    name: str
    description: Optional[str] = None
    is_default: bool
    created_at: datetime
    updated_at: datetime


class WatchlistItemCreate(BaseModel):
    stock_symbol_id: Optional[str] = None
    symbol: str = Field(..., min_length=1, max_length=24)
    exchange: str = Field(default="NSE", min_length=1, max_length=24)
    target_price: Optional[Decimal] = Field(default=None, ge=0)
    risk_threshold: Optional[Decimal] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class WatchlistItemResponse(BaseModel):
    id: str
    watchlist_id: str
    stock_symbol_id: Optional[str] = None
    symbol: str
    exchange: str
    target_price: Optional[Decimal] = None
    risk_threshold: Optional[Decimal] = None
    notes: Optional[str] = None
    created_at: datetime
