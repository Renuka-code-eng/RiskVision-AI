"""Beta calculation using aligned stock/portfolio and benchmark returns."""

from typing import Dict, List, Optional

import numpy as np
import pandas as pd

from app.calculations.validation import align_return_series


def compute_beta(
    asset_returns: pd.Series,
    benchmark_returns: pd.Series,
) -> Dict[str, object]:
    """Compute Cov(asset, benchmark) / Var(benchmark) on aligned return series."""
    aligned_asset, aligned_bench, warnings, coverage = align_return_series(
        asset_returns, benchmark_returns
    )

    bench_var = float(np.var(aligned_bench.to_numpy(dtype="float64"), ddof=1))
    if bench_var <= 1e-14:
        warnings.append("Benchmark return variance is zero; beta is undefined.")
        beta_val: Optional[float] = None
    else:
        cov_matrix = np.cov(
            aligned_asset.to_numpy(dtype="float64"),
            aligned_bench.to_numpy(dtype="float64"),
            ddof=1,
        )
        beta_val = round(float(cov_matrix[0, 1] / bench_var), 6)

    return {
        "beta": beta_val,
        "observations": len(aligned_asset),
        "data_coverage": coverage,
        "warnings": warnings,
    }
