"""Performance analytics: total return, CAGR, excess return, best/worst periods, recovery."""

from typing import Dict, List, Optional, Sequence

import pandas as pd

from app.calculations.drawdown import compute_drawdown
from app.calculations.returns import ReturnMethod, compute_returns_from_prices
from app.calculations.validation import align_return_series


def compute_performance(
    prices: Sequence[float],
    timestamps: Optional[Sequence[str]] = None,
    benchmark_prices: Optional[Sequence[float]] = None,
    risk_free_rate: float = 0.065,
    method: ReturnMethod = "simple",
    trading_periods_per_year: int = 252,
) -> Dict[str, object]:
    """Calculate total return, CAGR, excess return, best/worst period, and drawdown recovery."""
    res = compute_returns_from_prices(
        prices=prices,
        timestamps=timestamps,
        method=method,
        frequency="daily",
        trading_periods_per_year=trading_periods_per_year,
    )
    ret: pd.Series = res["returns"]  # type: ignore[assignment]
    warnings: List[str] = list(res["warnings"])  # type: ignore[arg-type]

    total_return = float(res["total_return"])  # type: ignore[arg-type]
    cagr = float(res["annualized_return"])  # type: ignore[arg-type]
    best_period = float(ret.max())
    worst_period = float(ret.min())

    dd = compute_drawdown(prices=prices, timestamps=timestamps)
    excess_vs_rf = cagr - risk_free_rate

    benchmark_relative_return: Optional[float] = None
    if benchmark_prices is not None and len(benchmark_prices) >= 2:
        bench_res = compute_returns_from_prices(
            prices=benchmark_prices,
            timestamps=timestamps if timestamps and len(timestamps) == len(benchmark_prices) else None,
            method=method,
            frequency="daily",
            trading_periods_per_year=trading_periods_per_year,
        )
        bench_ret: pd.Series = bench_res["returns"]  # type: ignore[assignment]
        aligned_a, aligned_b, align_warnings, _ = align_return_series(ret, bench_ret)
        warnings.extend(align_warnings)
        cum_a = float((1.0 + aligned_a).prod() - 1.0)
        cum_b = float((1.0 + aligned_b).prod() - 1.0)
        benchmark_relative_return = round(cum_a - cum_b, 6)

    return {
        "total_return": round(total_return, 6),
        "total_return_percent": round(total_return * 100.0, 4),
        "annualized_return": round(cagr, 6),
        "cagr": round(cagr, 6),
        "cagr_percent": round(cagr * 100.0, 4),
        "excess_return_over_rf": round(excess_vs_rf, 6),
        "benchmark_relative_return": benchmark_relative_return,
        "best_period_return": round(best_period, 6),
        "worst_period_return": round(worst_period, 6),
        "max_drawdown_percent": dd["max_drawdown_percent"],
        "recovery_duration_periods": dd["recovery_duration_periods"],
        "risk_free_rate": risk_free_rate,
        "observations": len(ret),
        "trading_periods_per_year": trading_periods_per_year,
        "data_coverage": res["data_coverage"],
        "warnings": warnings,
    }
