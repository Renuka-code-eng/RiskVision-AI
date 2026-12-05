"""Input validation, price cleaning, corporate-action adjustment, and series alignment."""

from typing import Dict, Iterable, List, Optional, Sequence, Tuple

import numpy as np
import pandas as pd

from app.core.exceptions import AppException


def clean_price_series(
    prices: Sequence[float],
    timestamps: Optional[Sequence[str]] = None,
    split_factors: Optional[Sequence[float]] = None,
    dividend_adjustments: Optional[Sequence[float]] = None,
) -> Tuple[pd.Series, List[str], float]:
    """Validate and clean a price series, returning (Series, warnings, coverage_ratio)."""
    if not prices or len(prices) < 2:
        raise AppException("At least 2 price observations are required", code="insufficient_data")

    warnings: List[str] = []
    raw_count = len(prices)

    if timestamps is not None:
        if len(timestamps) != raw_count:
            raise AppException(
                "Timestamps length must match prices length", code="invalid_input"
            )
        idx = pd.to_datetime(list(timestamps), errors="coerce", utc=True)
        invalid_ts = int(idx.isna().sum())
        if invalid_ts > 0:
            warnings.append(f"Dropped {invalid_ts} observation(s) with invalid timestamps.")
        series = pd.Series(list(prices), index=idx, dtype="float64")
        series = series[series.index.notna()]
        dup_count = int(series.index.duplicated(keep="last").sum())
        if dup_count > 0:
            warnings.append(f"Deduplicated {dup_count} duplicate timestamp(s), keeping latest.")
            series = series[~series.index.duplicated(keep="last")]
        series = series.sort_index()
    else:
        series = pd.Series(list(prices), index=pd.RangeIndex(raw_count), dtype="float64")

    if split_factors is not None:
        if len(split_factors) != raw_count:
            raise AppException("split_factors length must match prices length", code="invalid_input")
        factors = pd.Series(list(split_factors), index=series.index[: len(split_factors)], dtype="float64")
        factors = factors.replace(0, np.nan).fillna(1.0)
        series = series / factors
        warnings.append("Applied corporate-action split factor adjustments.")

    if dividend_adjustments is not None:
        if len(dividend_adjustments) != raw_count:
            raise AppException(
                "dividend_adjustments length must match prices length", code="invalid_input"
            )
        divs = pd.Series(list(dividend_adjustments), index=series.index[: len(dividend_adjustments)], dtype="float64").fillna(0.0)
        series = series + divs
        warnings.append("Applied dividend price adjustments.")

    series = series.replace([np.inf, -np.inf], np.nan)
    missing_count = int(series.isna().sum())
    if missing_count > 0:
        warnings.append(f"Removed {missing_count} missing or non-finite price observation(s).")
        series = series.dropna()

    non_positive = int((series <= 0).sum())
    if non_positive > 0:
        warnings.append(f"Removed {non_positive} non-positive price observation(s).")
        series = series[series > 0]

    if len(series) < 2:
        raise AppException(
            "Insufficient valid positive prices after cleaning (minimum 2 required)",
            code="insufficient_valid_data",
        )

    coverage = round(len(series) / raw_count, 4)
    return series, warnings, coverage


def validate_weights(
    weights: Sequence[float],
    allow_short: bool = False,
) -> Tuple[np.ndarray, List[str]]:
    """Validate and normalize portfolio weights to sum to 1.0."""
    if not weights:
        raise AppException("Portfolio weights cannot be empty", code="invalid_weights")

    arr = np.asarray(weights, dtype="float64")
    if not np.all(np.isfinite(arr)):
        raise AppException("Portfolio weights must be finite numbers", code="invalid_weights")
    if not allow_short and np.any(arr < 0):
        raise AppException("Negative portfolio weights are not permitted", code="invalid_weights")

    total = float(np.sum(arr))
    if abs(total) < 1e-12:
        raise AppException("Sum of portfolio weights cannot be zero", code="invalid_weights")

    warnings: List[str] = []
    if abs(total - 1.0) > 1e-4:
        warnings.append(f"Normalized portfolio weights from sum={total:.4f} to 1.0000.")
        arr = arr / total

    return arr, warnings


def align_return_series(
    asset_returns: pd.Series,
    benchmark_returns: pd.Series,
) -> Tuple[pd.Series, pd.Series, List[str], float]:
    """Align asset and benchmark return series on common index."""
    warnings: List[str] = []
    df = pd.concat(
        [asset_returns.rename("asset"), benchmark_returns.rename("bench")],
        axis=1,
        join="inner",
    ).replace([np.inf, -np.inf], np.nan).dropna()

    total_expected = max(len(asset_returns), len(benchmark_returns), 1)
    if len(df) < 2:
        raise AppException(
            "Insufficient overlapping return observations between asset and benchmark",
            code="insufficient_aligned_data",
        )

    if len(df) < total_expected:
        warnings.append(
            f"Aligned {len(df)} overlapping return observations out of {total_expected} inputs."
        )

    coverage = round(len(df) / total_expected, 4)
    return df["asset"], df["bench"], warnings, coverage


def align_asset_return_matrix(
    returns_by_symbol: Dict[str, pd.Series],
) -> Tuple[pd.DataFrame, List[str], float]:
    """Align multiple asset return series into a synchronized DataFrame."""
    if len(returns_by_symbol) < 1:
        raise AppException("At least one asset return series is required", code="invalid_input")

    df = pd.DataFrame(returns_by_symbol).replace([np.inf, -np.inf], np.nan)
    raw_rows = max(len(df), 1)
    clean_df = df.dropna(how="any")
    warnings: List[str] = []

    if len(clean_df) < 2:
        raise AppException(
            "Fewer than 2 synchronized return rows remain across portfolio assets",
            code="insufficient_aligned_data",
        )

    if len(clean_df) < raw_rows:
        warnings.append(
            f"Dropped {raw_rows - len(clean_df)} incomplete date row(s) across assets."
        )

    coverage = round(len(clean_df) / raw_rows, 4)
    return clean_df, warnings, coverage
