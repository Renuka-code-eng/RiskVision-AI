"""Pydantic schemas for Phase 4 quantitative analytics endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class AnalyticsMeta(BaseModel):
    """Standard metadata attached to every quantitative calculation response."""

    unit: str
    period: str
    method: str
    confidence_level: Optional[float] = None
    calculation_timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data_coverage: float = 1.0
    warnings: List[str] = Field(default_factory=list)


class AnalyticsEnvelope(BaseModel):
    """Consistent structured envelope for calculated financial analytics."""

    success: bool = True
    value: Any
    details: Dict[str, Any] = Field(default_factory=dict)
    meta: AnalyticsMeta


class PriceSeriesRequest(BaseModel):
    prices: List[float] = Field(..., min_length=2)
    timestamps: Optional[List[str]] = None
    benchmark_prices: Optional[List[float]] = None
    method: Literal["simple", "log"] = "simple"
    period: str = "1Y"
    trading_periods_per_year: int = Field(default=252, ge=1, le=366)
    risk_free_rate: float = Field(default=0.065, ge=-0.1, le=0.5)
    rolling_window: int = Field(default=20, ge=2, le=252)


class StockRiskRequest(PriceSeriesRequest):
    debt_to_equity: Optional[float] = Field(default=None, ge=0)
    illiquidity_score: Optional[float] = Field(default=None, ge=0, le=100)


class VarRequest(BaseModel):
    returns: List[float] = Field(..., min_length=2)
    method: Literal["historical", "parametric", "monte_carlo"] = "historical"
    confidence_level: float = Field(default=0.95, gt=0.5, lt=1.0)
    holding_period_days: int = Field(default=1, ge=1, le=252)
    portfolio_value: float = Field(default=100_000.0, ge=0)
    period: str = "1Y"
    num_simulations: int = Field(default=10_000, ge=100, le=100_000)
    seed: Optional[int] = 42


class PortfolioPositionInput(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=24)
    quantity: float = Field(..., ge=0)
    current_price: float = Field(..., ge=0)
    sector: str = "Unspecified"
    asset_class: str = "Equity"
    country: str = "India"


class PortfolioAnalyticsRequest(BaseModel):
    positions: List[PortfolioPositionInput] = Field(..., min_length=1)
    returns_by_symbol: Dict[str, List[float]]
    benchmark_returns: Optional[List[float]] = None
    risk_free_rate: float = Field(default=0.065, ge=-0.1, le=0.5)
    trading_periods_per_year: int = Field(default=252, ge=1, le=366)
    confidence_level: float = Field(default=0.95, gt=0.5, lt=1.0)
    period: str = "1Y"


class CreditRiskRequest(BaseModel):
    probability_of_default: float = Field(..., ge=0.0, le=1.0)
    loss_given_default: float = Field(..., ge=0.0, le=1.0)
    exposure_at_default: float = Field(..., ge=0.0)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    pd_source: Literal["observed", "estimated"] = "estimated"
    lgd_source: Literal["observed", "estimated"] = "estimated"
    ead_source: Literal["observed", "estimated"] = "observed"
    period: str = "1Y"


class LiquidityRiskRequest(BaseModel):
    closes: List[float] = Field(..., min_length=2)
    volumes: List[float] = Field(..., min_length=2)
    bid_prices: Optional[List[float]] = None
    ask_prices: Optional[List[float]] = None
    period: str = "3M"


class CorrelationRequest(BaseModel):
    returns_by_symbol: Dict[str, List[float]]
    trading_periods_per_year: int = Field(default=252, ge=1, le=366)
    period: str = "1Y"
