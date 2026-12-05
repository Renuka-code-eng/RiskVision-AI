"""Service layer orchestrating quantitative financial analytics calculations."""

import pandas as pd

from app.calculations import (
    compute_beta,
    compute_composite_risk_score,
    compute_correlation_and_covariance,
    compute_drawdown,
    compute_expected_credit_loss,
    compute_expected_shortfall,
    compute_liquidity_analytics,
    compute_performance,
    compute_portfolio_analytics,
    compute_returns_from_prices,
    compute_sharpe_ratio,
    compute_var,
    compute_volatility,
)
from app.schemas.analytics import (
    AnalyticsEnvelope,
    AnalyticsMeta,
    CorrelationRequest,
    CreditRiskRequest,
    LiquidityRiskRequest,
    PortfolioAnalyticsRequest,
    PriceSeriesRequest,
    StockRiskRequest,
    VarRequest,
)


def run_stock_performance(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    res = compute_performance(
        prices=payload.prices,
        timestamps=payload.timestamps,
        benchmark_prices=payload.benchmark_prices,
        risk_free_rate=payload.risk_free_rate,
        method=payload.method,
        trading_periods_per_year=payload.trading_periods_per_year,
    )
    return AnalyticsEnvelope(
        value=res["total_return_percent"],
        details=res,
        meta=AnalyticsMeta(
            unit="percent",
            period=payload.period,
            method=f"{payload.method}_returns_cagr",
            data_coverage=float(res["data_coverage"]),  # type: ignore[arg-type]
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_stock_volatility(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    res = compute_volatility(
        prices=payload.prices,
        timestamps=payload.timestamps,
        method=payload.method,
        trading_periods_per_year=payload.trading_periods_per_year,
        rolling_window=payload.rolling_window,
        benchmark_prices=payload.benchmark_prices,
    )
    return AnalyticsEnvelope(
        value=res["annualized_volatility_percent"],
        details=res,
        meta=AnalyticsMeta(
            unit="percent_annualized",
            period=payload.period,
            method=f"std_{payload.method}_sqrt_{payload.trading_periods_per_year}",
            data_coverage=float(res["data_coverage"]),  # type: ignore[arg-type]
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_stock_drawdown(payload: PriceSeriesRequest) -> AnalyticsEnvelope:
    res = compute_drawdown(prices=payload.prices, timestamps=payload.timestamps)
    return AnalyticsEnvelope(
        value=res["max_drawdown_percent"],
        details=res,
        meta=AnalyticsMeta(
            unit="percent",
            period=payload.period,
            method="running_peak_drawdown",
            data_coverage=float(res["data_coverage"]),  # type: ignore[arg-type]
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_stock_risk(payload: StockRiskRequest) -> AnalyticsEnvelope:
    ret_res = compute_returns_from_prices(
        prices=payload.prices,
        timestamps=payload.timestamps,
        method=payload.method,
        trading_periods_per_year=payload.trading_periods_per_year,
    )
    vol_res = compute_volatility(
        prices=payload.prices,
        timestamps=payload.timestamps,
        method=payload.method,
        trading_periods_per_year=payload.trading_periods_per_year,
        rolling_window=payload.rolling_window,
    )
    dd_res = compute_drawdown(prices=payload.prices, timestamps=payload.timestamps)
    ret_series: pd.Series = ret_res["returns"]  # type: ignore[assignment]
    sharpe_res = compute_sharpe_ratio(
        ret_series,
        risk_free_rate=payload.risk_free_rate,
        trading_periods_per_year=payload.trading_periods_per_year,
    )

    beta_val = None
    extra_warnings = list(vol_res["warnings"]) + list(dd_res["warnings"]) + list(sharpe_res["warnings"])  # type: ignore[arg-type]
    if payload.benchmark_prices is not None and len(payload.benchmark_prices) >= 2:
        bench_res = compute_returns_from_prices(
            prices=payload.benchmark_prices,
            method=payload.method,
            trading_periods_per_year=payload.trading_periods_per_year,
        )
        beta_res = compute_beta(ret_series, bench_res["returns"])  # type: ignore[arg-type]
        beta_val = beta_res["beta"]
        extra_warnings.extend(beta_res["warnings"])  # type: ignore[arg-type]

    score_res = compute_composite_risk_score(
        annualized_volatility_pct=float(vol_res["annualized_volatility_percent"]),  # type: ignore[arg-type]
        max_drawdown_magnitude_pct=float(dd_res["drawdown_magnitude_percent"]),  # type: ignore[arg-type]
        beta=float(beta_val) if beta_val is not None else None,
        debt_to_equity=payload.debt_to_equity,
        illiquidity_score=payload.illiquidity_score,
    )
    all_warnings = extra_warnings + list(score_res["warnings"])  # type: ignore[arg-type]

    return AnalyticsEnvelope(
        value=score_res["score"],
        details={
            "risk_score": score_res,
            "annualized_volatility_percent": vol_res["annualized_volatility_percent"],
            "max_drawdown_percent": dd_res["max_drawdown_percent"],
            "beta": beta_val,
            "sharpe_ratio": sharpe_res["sharpe_ratio"],
        },
        meta=AnalyticsMeta(
            unit="score_0_to_100",
            period=payload.period,
            method=f"composite_risk_v{score_res['methodology_version']}",
            data_coverage=float(score_res["data_coverage"]),  # type: ignore[arg-type]
            warnings=all_warnings,
        ),
    )


def run_portfolio_analytics(payload: PortfolioAnalyticsRequest) -> AnalyticsEnvelope:
    res = compute_portfolio_analytics(
        positions=[p.model_dump() for p in payload.positions],
        returns_by_symbol=payload.returns_by_symbol,
        benchmark_returns=payload.benchmark_returns,
        risk_free_rate=payload.risk_free_rate,
        trading_periods_per_year=payload.trading_periods_per_year,
        confidence_level=payload.confidence_level,
    )
    return AnalyticsEnvelope(
        value=res["portfolio_value"],
        details=res,
        meta=AnalyticsMeta(
            unit="currency_and_percent",
            period=payload.period,
            method="covariance_weighted_portfolio_analytics",
            confidence_level=payload.confidence_level,
            data_coverage=float(res["data_coverage"]),  # type: ignore[arg-type]
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_portfolio_var(payload: VarRequest) -> AnalyticsEnvelope:
    res = compute_var(
        returns=payload.returns,
        method=payload.method,
        confidence_level=payload.confidence_level,
        holding_period_days=payload.holding_period_days,
        portfolio_value=payload.portfolio_value,
        num_simulations=payload.num_simulations,
        seed=payload.seed,
    )
    return AnalyticsEnvelope(
        value=res["estimated_loss"],
        details=res,
        meta=AnalyticsMeta(
            unit="estimated_loss_currency",
            period=payload.period,
            method=f"var_{payload.method}",
            confidence_level=payload.confidence_level,
            data_coverage=1.0,
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_expected_shortfall(payload: VarRequest) -> AnalyticsEnvelope:
    res = compute_expected_shortfall(
        returns=payload.returns,
        method=payload.method,
        confidence_level=payload.confidence_level,
        holding_period_days=payload.holding_period_days,
        portfolio_value=payload.portfolio_value,
        num_simulations=payload.num_simulations,
        seed=payload.seed,
    )
    return AnalyticsEnvelope(
        value=res["estimated_loss"],
        details=res,
        meta=AnalyticsMeta(
            unit="estimated_tail_loss_currency",
            period=payload.period,
            method=f"expected_shortfall_{payload.method}",
            confidence_level=payload.confidence_level,
            data_coverage=1.0,
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_credit_risk(payload: CreditRiskRequest) -> AnalyticsEnvelope:
    res = compute_expected_credit_loss(
        probability_of_default=payload.probability_of_default,
        loss_given_default=payload.loss_given_default,
        exposure_at_default=payload.exposure_at_default,
        currency=payload.currency,
        pd_source=payload.pd_source,
        lgd_source=payload.lgd_source,
        ead_source=payload.ead_source,
    )
    return AnalyticsEnvelope(
        value=res["expected_credit_loss"],
        details=res,
        meta=AnalyticsMeta(
            unit=payload.currency,
            period=payload.period,
            method="ecl_pd_lgd_ead",
            data_coverage=1.0,
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_liquidity_risk(payload: LiquidityRiskRequest) -> AnalyticsEnvelope:
    res = compute_liquidity_analytics(
        closes=payload.closes,
        volumes=payload.volumes,
        bid_prices=payload.bid_prices,
        ask_prices=payload.ask_prices,
    )
    return AnalyticsEnvelope(
        value=res["average_daily_turnover"],
        details=res,
        meta=AnalyticsMeta(
            unit="currency_turnover_and_amihud",
            period=payload.period,
            method="adv_turnover_amihud",
            data_coverage=1.0,
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )


def run_correlation(payload: CorrelationRequest) -> AnalyticsEnvelope:
    res = compute_correlation_and_covariance(
        returns_by_symbol=payload.returns_by_symbol,
        trading_periods_per_year=payload.trading_periods_per_year,
    )
    return AnalyticsEnvelope(
        value=res["correlation_matrix"],
        details=res,
        meta=AnalyticsMeta(
            unit="pearson_correlation",
            period=payload.period,
            method="pearson_aligned_returns",
            data_coverage=float(res["data_coverage"]),  # type: ignore[arg-type]
            warnings=list(res["warnings"]),  # type: ignore[arg-type]
        ),
    )
