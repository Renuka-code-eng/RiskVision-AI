"""Quantitative financial analytics endpoints (Phase 4)."""

from fastapi import APIRouter

from app.schemas.analytics import (
    AnalyticsEnvelope,
    CorrelationRequest,
    CreditRiskRequest,
    LiquidityRiskRequest,
    PortfolioAnalyticsRequest,
    PriceSeriesRequest,
    StockRiskRequest,
    VarRequest,
)
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Quantitative Analytics"])


@router.post(
    "/stocks/performance",
    response_model=AnalyticsEnvelope,
    summary="Calculate stock performance metrics (total return, CAGR, benchmark excess)",
)
def stock_performance(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    return analytics_service.run_stock_performance(payload)


@router.post(
    "/stocks/volatility",
    response_model=AnalyticsEnvelope,
    summary="Calculate stock daily, rolling, and annualized volatility",
)
def stock_volatility(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    return analytics_service.run_stock_volatility(payload)


@router.post(
    "/stocks/drawdown",
    response_model=AnalyticsEnvelope,
    summary="Calculate running peak, drawdown series, max drawdown, and recovery duration",
)
def stock_drawdown(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    return analytics_service.run_stock_drawdown(payload)


@router.post(
    "/stocks/risk",
    response_model=AnalyticsEnvelope,
    summary="Calculate composite stock risk score, beta, Sharpe, volatility, and drawdown",
)
def stock_risk(payload: StockRiskRequest) -> AnalyticsEnvelope:
    return analytics_service.run_stock_risk(payload)


@router.post(
    "/portfolio",
    response_model=AnalyticsEnvelope,
    summary="Calculate full portfolio risk analytics, allocations, concentration, and MRC/CRC",
)
def portfolio_analytics(payload: PortfolioAnalyticsRequest) -> AnalyticsEnvelope:
    return analytics_service.run_portfolio_analytics(payload)


@router.post(
    "/portfolio/var",
    response_model=AnalyticsEnvelope,
    summary="Calculate Value at Risk (Historical, Parametric, Monte Carlo)",
)
def portfolio_var(payload: VarRequest) -> AnalyticsEnvelope:
    return analytics_service.run_portfolio_var(payload)


@router.post(
    "/portfolio/expected-shortfall",
    response_model=AnalyticsEnvelope,
    summary="Calculate Expected Shortfall (CVaR) beyond VaR threshold",
)
def portfolio_expected_shortfall(payload: VarRequest) -> AnalyticsEnvelope:
    return analytics_service.run_expected_shortfall(payload)


@router.post(
    "/credit",
    response_model=AnalyticsEnvelope,
    summary="Calculate Expected Credit Loss (ECL = PD * LGD * EAD)",
)
def credit_risk(payload: CreditRiskRequest) -> AnalyticsEnvelope:
    return analytics_service.run_credit_risk(payload)


@router.post(
    "/liquidity",
    response_model=AnalyticsEnvelope,
    summary="Calculate ADV, turnover, Amihud illiquidity proxy, and optional bid-ask spread",
)
def liquidity_risk(payload: LiquidityRiskRequest) -> AnalyticsEnvelope:
    return analytics_service.run_liquidity_risk(payload)


@router.post(
    "/correlation",
    response_model=AnalyticsEnvelope,
    summary="Calculate aligned asset correlation and annualized covariance matrices",
)
def correlation(payload: CorrelationRequest) -> AnalyticsEnvelope:
    return analytics_service.run_correlation(payload)
