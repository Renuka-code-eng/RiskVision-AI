"""Portfolio, holdings, and transaction schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field


class PortfolioCreate(BaseModel):
    """Create portfolio payload."""

    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    base_currency: str = Field(default="INR", min_length=3, max_length=3, pattern="^[A-Z]{3}$")
    benchmark_symbol: Optional[str] = Field(default="NIFTY50", max_length=30)
    is_default: bool = False


class PortfolioUpdate(BaseModel):
    """Update portfolio payload."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    base_currency: Optional[str] = Field(default=None, min_length=3, max_length=3, pattern="^[A-Z]{3}$")
    benchmark_symbol: Optional[str] = Field(default=None, max_length=30)
    is_default: Optional[bool] = None


class PortfolioResponse(BaseModel):
    """Portfolio record."""

    id: str
    user_id: str
    name: str
    description: Optional[str] = None
    base_currency: str
    benchmark_symbol: Optional[str] = None
    is_default: bool
    created_at: datetime
    updated_at: datetime


class HoldingCreate(BaseModel):
    """Add holding to a portfolio."""

    symbol: str = Field(..., min_length=1, max_length=24)
    exchange: str = Field(default="NSE", min_length=1, max_length=24)
    asset_name: str = Field(..., min_length=1, max_length=160)
    sector: Optional[str] = Field(default=None, max_length=80)
    quantity: Decimal = Field(..., ge=0)
    average_buy_price: Decimal = Field(..., ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=3, pattern="^[A-Z]{3}$")
    stock_symbol_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class HoldingUpdate(BaseModel):
    """Update holding quantity or cost basis."""

    asset_name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    sector: Optional[str] = Field(default=None, max_length=80)
    quantity: Optional[Decimal] = Field(default=None, ge=0)
    average_buy_price: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class HoldingResponse(BaseModel):
    """Portfolio holding record."""

    id: str
    portfolio_id: str
    stock_symbol_id: Optional[str] = None
    symbol: str
    exchange: str
    asset_name: str
    sector: Optional[str] = None
    quantity: Decimal
    average_buy_price: Decimal
    currency: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TransactionCreate(BaseModel):
    """Record a portfolio transaction."""

    holding_id: Optional[str] = None
    symbol: str = Field(..., min_length=1, max_length=24)
    exchange: str = Field(default="NSE", min_length=1, max_length=24)
    transaction_type: str = Field(..., pattern="^(buy|sell|dividend|split|fee|deposit|withdrawal)$")
    quantity: Decimal = Field(..., ge=0)
    price_per_unit: Decimal = Field(..., ge=0)
    fees: Decimal = Field(default=Decimal("0"), ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=3, pattern="^[A-Z]{3}$")
    executed_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class TransactionResponse(BaseModel):
    """Portfolio transaction record."""

    id: str
    portfolio_id: str
    holding_id: Optional[str] = None
    symbol: str
    exchange: str
    transaction_type: str
    quantity: Decimal
    price_per_unit: Decimal
    fees: Decimal
    currency: str
    executed_at: datetime
    notes: Optional[str] = None
    created_at: datetime
