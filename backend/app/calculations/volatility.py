"""Historical, rolling, and annualized volatility analytics."""

from typing import Dict, List, Optional, Sequence

import numpy as np
import pandas as pd

from app.calculations.returns import ReturnMethod, compute_returns_from_prices


def compute_volatility(
    prices: Sequence[float],
    timestamps: Optional[Sequence[str]] = None,
    method: ReturnMethod = "simple",
    trading_periods_per_year: int = 252,
    rolling_window: int = 20,
    benchmark_prices: Optional[Sequence[float]] = None,
) -> Dict[str, object]:
    """Compute period volatility, annualized volatility, rolling series, and optional benchmark comparison."""
    ret_result = compute_returns_from_prices(
        prices=prices,
        timestamps=timestamps,
        method=method,
        frequency="daily",
        trading_periods_per_year=trading_periods_per_year,
    )
    ret: pd.Series = ret_result["returns"]  # type: ignore[assignment]
    warnings: List[str] = list(ret_result["warnings"])  # type: ignore[arg-type]

    period_std = float(ret.std(ddof=1)) if len(ret) > 1 else 0.0
    annualized_vol = float(period_std * np.sqrt(trading_periods_per_year))

    effective_window = min(max(2, rolling_window), len(ret))
    if effective_window < rolling_window:
        warnings.append(
            f"Rolling window adjusted from {rolling_window} to {effective_window} due to series length."
        )

    rolling_series = (
        ret.rolling(window=effective_window).std(ddof=1) * np.sqrt(trading_periods_per_year)
    ).dropna()

    comparison: Optional[Dict[str, float]] = None
    if benchmark_prices is not None and len(benchmark_prices) >= 2:
        bench_res = compute_returns_from_prices(
            prices=benchmark_prices,
            method=method,
            frequency="daily",
            trading_periods_per_year=trading_periods_per_year,
        )
        bench_ret: pd.Series = bench_res["returns"]  # type: ignore[assignment]
        bench_ann_vol = float(bench_ret.std(ddof=1) * np.sqrt(trading_periods_per_year))
        comparison = {
            "benchmark_annualized_volatility": round(bench_ann_vol, 6),
            "volatility_spread": round(annualized_vol - bench_ann_vol, 6),
            "volatility_ratio": round(annualized_vol / bench_ann_vol, 4) if bench_ann_vol > 0 else 0.0,
        }

    return {
        "period_volatility": round(period_std, 6),
        "annualized_volatility": round(annualized_vol, 6),
        "annualized_volatility_percent": round(annualized_vol * 100.0, 4),
        "rolling_window": effective_window,
        "rolling_annualized_volatility": [round(float(x), 6) for x in rolling_series.tolist()],
        "comparison": comparison,
        "trading_periods_per_year": trading_periods_per_year,
        "observations": len(ret),
        "data_coverage": ret_result["data_coverage"],
        "warnings": warnings,
    }
