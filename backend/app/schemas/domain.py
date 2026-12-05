"""Schemas for market data, risk analytics, news, events, AI, scenarios, reports, and alerts."""

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# --- Market & Stocks ---
class MarketIndexResponse(BaseModel):
    id: str
    symbol: str
    name: str
    exchange: str
    region: str
    currency: str
    current_value: Optional[Decimal] = None
    change_absolute: Optional[Decimal] = None
    change_percent: Optional[Decimal] = None
    market_status: str
    data_quality_status: str
    retrieved_at: datetime


class EconomicIndicatorResponse(BaseModel):
    id: str
    indicator_code: str
    name: str
    country: str
    category: str
    value: Decimal
    unit: str
    observation_date: date
    frequency: str
    source_url: Optional[str] = None
    data_quality_status: str
    retrieved_at: datetime


class CompanyResponse(BaseModel):
    id: str
    name: str
    legal_name: Optional[str] = None
    isin: Optional[str] = None
    sector: str
    industry: Optional[str] = None
    country: str
    website_url: Optional[str] = None
    data_quality_status: str
    retrieved_at: datetime


class StockSymbolResponse(BaseModel):
    id: str
    company_id: str
    symbol: str
    exchange: str
    country: str
    currency: str
    asset_type: str
    is_primary: bool
    is_active: bool
    data_quality_status: str
    retrieved_at: datetime


# --- Risk ---
class RiskAssessmentCreate(BaseModel):
    entity_type: str = Field(..., pattern="^(stock|portfolio|company|sector|country)$")
    entity_id: Optional[str] = None
    symbol: Optional[str] = Field(default=None, max_length=24)
    risk_domain: str = Field(
        ...,
        pattern="^(market|credit|liquidity|political|climate|geopolitical|company|composite)$",
    )
    overall_score: Decimal = Field(..., ge=0, le=100)
    risk_level: str = Field(..., pattern="^(low|moderate|elevated|high|critical)$")
    calculation_method: str = Field(..., min_length=2, max_length=120)
    summary: Optional[str] = Field(default=None, max_length=2000)
    assumptions: Optional[str] = Field(default=None, max_length=2000)
    analysis_period: str = Field(default="1Y", max_length=24)


class RiskAssessmentResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    entity_type: str
    entity_id: Optional[str] = None
    symbol: Optional[str] = None
    risk_domain: str
    overall_score: Decimal
    risk_level: str
    calculation_method: str
    summary: Optional[str] = None
    assumptions: Optional[str] = None
    analysis_period: str
    data_quality_status: str
    assessed_at: datetime
    created_at: datetime


class RiskEventResponse(BaseModel):
    id: str
    title: str
    description: str
    risk_category: str
    severity: str
    country: Optional[str] = None
    region: Optional[str] = None
    sector: Optional[str] = None
    source_name: str
    source_url: Optional[str] = None
    verification_status: str
    event_timestamp: datetime
    retrieved_at: datetime


# --- News & Global Events ---
class NewsArticleResponse(BaseModel):
    id: str
    title: str
    summary: Optional[str] = None
    category: str
    publisher: str
    author: Optional[str] = None
    source_url: str
    country: Optional[str] = None
    data_quality_status: str
    published_at: datetime
    retrieved_at: datetime


class GlobalEventResponse(BaseModel):
    id: str
    title: str
    summary: str
    event_type: str
    severity: str
    country: Optional[str] = None
    region: Optional[str] = None
    source_name: str
    source_url: Optional[str] = None
    verification_status: str
    event_timestamp: datetime
    retrieved_at: datetime


class CountryRiskResponse(BaseModel):
    id: str
    country_code: str
    country_name: str
    region: str
    political_risk_score: Optional[Decimal] = None
    geopolitical_risk_score: Optional[Decimal] = None
    climate_risk_score: Optional[Decimal] = None
    economic_risk_score: Optional[Decimal] = None
    composite_risk_score: Decimal
    risk_level: str
    summary: Optional[str] = None
    assessed_at: datetime


# --- AI Conversations & Messages ---
class AIConversationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    context_type: str = Field(default="general", pattern="^(general|stock|portfolio|event|scenario)$")
    context_symbol: Optional[str] = Field(default=None, max_length=24)
    portfolio_id: Optional[str] = None


class AIConversationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    context_type: str
    context_symbol: Optional[str] = None
    portfolio_id: Optional[str] = None
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class AIMessageCreate(BaseModel):
    role: str = Field(default="user", pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1, max_length=8000)


class AIMessageResponse(BaseModel):
    id: str
    conversation_id: str
    role: str
    content: str
    model_name: Optional[str] = None
    created_at: datetime


# --- Scenarios & Stress Testing ---
class ScenarioCreate(BaseModel):
    portfolio_id: Optional[str] = None
    name: str = Field(..., min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)
    scenario_type: str = Field(default="custom", pattern="^(bullish|base|bearish|macro_shock|custom|historical)$")
    interest_rate_shock_bps: Decimal = Field(default=Decimal("0"))
    inflation_shock_pct: Decimal = Field(default=Decimal("0"))
    equity_market_shock_pct: Decimal = Field(default=Decimal("0"))
    fx_shock_pct: Decimal = Field(default=Decimal("0"))
    commodity_shock_pct: Decimal = Field(default=Decimal("0"))
    assumptions: Dict[str, Any] = Field(default_factory=dict)


class ScenarioUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)
    interest_rate_shock_bps: Optional[Decimal] = None
    inflation_shock_pct: Optional[Decimal] = None
    equity_market_shock_pct: Optional[Decimal] = None
    fx_shock_pct: Optional[Decimal] = None
    commodity_shock_pct: Optional[Decimal] = None
    assumptions: Optional[Dict[str, Any]] = None


class ScenarioResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    portfolio_id: Optional[str] = None
    name: str
    description: Optional[str] = None
    scenario_type: str
    is_template: bool
    interest_rate_shock_bps: Decimal
    inflation_shock_pct: Decimal
    equity_market_shock_pct: Decimal
    fx_shock_pct: Decimal
    commodity_shock_pct: Decimal
    assumptions: Dict[str, Any]
    created_at: datetime
    updated_at: datetime


# --- Reports ---
class RiskReportCreate(BaseModel):
    portfolio_id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=200)
    report_type: str = Field(..., pattern="^(stock_research|portfolio_risk|scenario_summary|global_risk_brief)$")
    subject_symbol: Optional[str] = Field(default=None, max_length=24)
    analysis_period: str = Field(default="1Y", max_length=24)
    executive_summary: Optional[str] = Field(default=None, max_length=4000)
    report_payload: Dict[str, Any] = Field(default_factory=dict)


class RiskReportUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    executive_summary: Optional[str] = Field(default=None, max_length=4000)
    status: Optional[str] = Field(default=None, pattern="^(draft|generated|archived)$")


class RiskReportResponse(BaseModel):
    id: str
    user_id: str
    portfolio_id: Optional[str] = None
    title: str
    report_type: str
    subject_symbol: Optional[str] = None
    analysis_period: str
    executive_summary: Optional[str] = None
    report_payload: Dict[str, Any]
    status: str
    generated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Alerts ---
class AlertCreate(BaseModel):
    portfolio_id: Optional[str] = None
    symbol: Optional[str] = Field(default=None, max_length=24)
    title: str = Field(..., min_length=1, max_length=200)
    alert_type: str = Field(
        ...,
        pattern="^(price_threshold|volatility_spike|var_breach|risk_score|news_sentiment|geopolitical_event|climate_event)$",
    )
    condition_operator: str = Field(..., pattern="^(gt|gte|lt|lte|eq|event_match)$")
    threshold_value: Optional[Decimal] = None
    severity: str = Field(default="moderate", pattern="^(low|moderate|elevated|high|critical)$")
    is_active: bool = True


class AlertUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    threshold_value: Optional[Decimal] = None
    severity: Optional[str] = Field(default=None, pattern="^(low|moderate|elevated|high|critical)$")
    is_active: Optional[bool] = None


class AlertResponse(BaseModel):
    id: str
    user_id: str
    portfolio_id: Optional[str] = None
    symbol: Optional[str] = None
    title: str
    alert_type: str
    condition_operator: str
    threshold_value: Optional[Decimal] = None
    severity: str
    is_active: bool
    last_triggered_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
