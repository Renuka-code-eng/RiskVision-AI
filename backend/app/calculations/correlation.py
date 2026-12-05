"""Correlation and annualized covariance matrix analytics."""

from typing import Dict, List, Sequence

import pandas as pd

from app.calculations.validation import align_asset_return_matrix
from app.core.exceptions import AppException


def compute_correlation_and_covariance(
    returns_by_symbol: Dict[str, Sequence[float]],
    trading_periods_per_year: int = 252,
) -> Dict[str, object]:
    """Compute aligned correlation matrix and annualized covariance matrix."""
    if len(returns_by_symbol) < 2:
        raise AppException("At least 2 asset series are required for correlation", code="invalid_input")

    series_map = {sym: pd.Series(list(vals), dtype="float64") for sym, vals in returns_by_symbol.items()}
    df, warnings, coverage = align_asset_return_matrix(series_map)

    corr = df.corr().fillna(0.0)
    cov_ann = (df.cov(ddof=1) * trading_periods_per_year).fillna(0.0)
    labels: List[str] = list(corr.columns)

    return {
        "labels": labels,
        "correlation_matrix": [[round(float(v), 4) for v in row] for row in corr.to_numpy()],
        "covariance_matrix_annualized": [
            [round(float(v), 6) for v in row] for row in cov_ann.to_numpy()
        ],
        "observations": len(df),
        "trading_periods_per_year": trading_periods_per_year,
        "data_coverage": coverage,
        "warnings": warnings,
    }
