"""Stock and portfolio return calculations (simple, log, resampled, cumulative, annualized)."""

from typing import Dict, List, Literal, Optional, Sequence

import numpy as np
import pandas as pd

from app.calculations.validation import clean_price_series
from app.core.exceptions import AppException

ReturnMethod = Literal["simple", "log"]
Frequency = Literal["daily", "weekly", "monthly"]

TRADING_PERIODS_BY_FREQ: Dict[str, int] = {
    "daily": 252,
    "weekly": 52,
    "monthly": 12,
}


def compute_returns_from_prices(
    prices: Sequence[float],
    timestamps: Optional[Sequence[str]] = None,
    method: ReturnMethod = "simple",
    frequency: Frequency = "daily",
    trading_periods_per_year: Optional[int] = None,
    split_factors: Optional[Sequence[float]] = None,
    dividend_adjustments: Optional[Sequence[float]] = None,
) -> Dict[str, object]:
    """Calculate period returns, cumulative returns, total return, and annualized return."""
    series, warnings, coverage = clean_price_series(
        prices=prices,
        timestamps=timestamps,
        split_factors=split_factors,
        dividend_adjustments=dividend_adjustments,
    )

    if frequency != "daily":
        if not isinstance(series.index, pd.DatetimeIndex):
            raise AppException(
                "Timestamps are required to resample prices to weekly or monthly frequency",
                code="timestamps_required",
            )
        rule = "W-FRI" if frequency == "weekly" else "ME"
        series = series.resample(rule).last().dropna()
        if len(series) < 2:
            raise AppException(
                f"Insufficient observations after resampling to {frequency} frequency",
                code="insufficient_data",
            )

    periods_per_year = trading_periods_per_year or TRADING_PERIODS_BY_FREQ[frequency]

    if method == "log":
        ret = np.log(series / series.shift(1)).dropna()
        cumulative_series = np.exp(ret.cumsum()) - 1.0
    else:
        ret = series.pct_change().dropna()
        cumulative_series = (1.0 + ret).cumprod() - 1.0

    total_return = float(series.iloc[-1] / series.iloc[0] - 1.0)
    n_obs = len(ret)
    annualized_return = (
        float((1.0 + total_return) ** (periods_per_year / n_obs) - 1.0)
        if (1.0 + total_return) > 0 and n_obs > 0
        else -1.0
    )

    return {
        "returns": ret,
        "return_values": [round(float(x), 8) for x in ret.tolist()],
        "cumulative_returns": [round(float(x), 8) for x in cumulative_series.tolist()],
        "total_return": round(total_return, 8),
        "annualized_return": round(annualized_return, 8),
        "observations": n_obs,
        "frequency": frequency,
        "method": method,
        "trading_periods_per_year": periods_per_year,
        "data_coverage": coverage,
        "warnings": warnings,
    }
