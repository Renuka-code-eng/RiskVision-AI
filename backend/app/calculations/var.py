"""Value at Risk (VaR) engine: Historical, Parametric, and Monte Carlo methods."""

from typing import Dict, List, Literal, Optional, Sequence

import numpy as np
import pandas as pd
from scipy.stats import norm

from app.core.exceptions import AppException

VarMethod = Literal["historical", "parametric", "monte_carlo"]
SUPPORTED_CONFIDENCE = (0.95, 0.975, 0.99)


def _validate_var_inputs(
    returns: Sequence[float],
    confidence_level: float,
    holding_period_days: int,
    portfolio_value: float,
) -> pd.Series:
    if portfolio_value < 0:
        raise AppException("portfolio_value must be non-negative", code="invalid_input")
    if holding_period_days < 1:
        raise AppException("holding_period_days must be >= 1", code="invalid_input")
    if not (0.5 < confidence_level < 1.0):
        raise AppException("confidence_level must be strictly between 0.5 and 1.0", code="invalid_input")

    series = pd.Series(list(returns), dtype="float64").replace([np.inf, -np.inf], np.nan).dropna()
    if len(series) < 2:
        raise AppException("At least 2 valid return observations are required for VaR", code="insufficient_data")
    return series


def compute_var(
    returns: Sequence[float],
    method: VarMethod = "historical",
    confidence_level: float = 0.95,
    holding_period_days: int = 1,
    portfolio_value: float = 100_000.0,
    num_simulations: int = 10_000,
    seed: Optional[int] = 42,
) -> Dict[str, object]:
    """Calculate Value at Risk as a non-negative estimated loss percentage and currency amount."""
    series = _validate_var_inputs(returns, confidence_level, holding_period_days, portfolio_value)
    warnings: List[str] = []
    if round(confidence_level, 3) not in SUPPORTED_CONFIDENCE:
        warnings.append(
            f"Non-standard confidence level {confidence_level}; standard presets are 0.95, 0.975, 0.99."
        )

    arr = series.to_numpy(dtype="float64")
    mu = float(np.mean(arr))
    sigma = float(np.std(arr, ddof=1))
    alpha = 1.0 - confidence_level
    sqrt_h = float(np.sqrt(holding_period_days))

    if method == "historical":
        q = float(np.percentile(arr, alpha * 100.0))
        var_return = max(0.0, -q * sqrt_h)
        assumptions = (
            "Empirical historical quantile scaled by sqrt(holding_period). "
            "Assumes future return distribution resembles historical sample and i.i.d. scaling."
        )
    elif method == "parametric":
        z = float(norm.ppf(confidence_level))
        var_return = max(0.0, -(mu * holding_period_days - z * sigma * sqrt_h))
        assumptions = (
            "Normal (Gaussian) parametric variance-covariance model. "
            "May underestimate fat-tail losses during crisis regimes."
        )
    elif method == "monte_carlo":
        rng = np.random.default_rng(seed)
        draws = rng.normal(loc=mu, scale=sigma, size=(num_simulations, holding_period_days))
        horizon_returns = np.prod(1.0 + draws, axis=1) - 1.0
        q = float(np.percentile(horizon_returns, alpha * 100.0))
        var_return = max(0.0, -q)
        assumptions = (
            f"Monte Carlo simulation ({num_simulations} paths) assuming i.i.d. normally distributed period returns."
        )
    else:
        raise AppException(f"Unsupported VaR method: {method}", code="invalid_method")

    estimated_loss = portfolio_value * var_return

    return {
        "var_percent": round(var_return * 100.0, 4),
        "var_fraction": round(var_return, 6),
        "estimated_loss": round(estimated_loss, 2),
        "portfolio_value": round(portfolio_value, 2),
        "confidence_level": confidence_level,
        "holding_period_days": holding_period_days,
        "method": method,
        "loss_sign_convention": "non_negative_loss_amount",
        "assumptions": assumptions,
        "observations": len(arr),
        "warnings": warnings,
    }
