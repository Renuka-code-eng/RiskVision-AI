"""Expected Shortfall (Conditional Value at Risk / CVaR) analytics."""

from typing import Dict, List, Optional, Sequence

import numpy as np
from scipy.stats import norm

from app.calculations.var import VarMethod, _validate_var_inputs


def compute_expected_shortfall(
    returns: Sequence[float],
    method: VarMethod = "historical",
    confidence_level: float = 0.95,
    holding_period_days: int = 1,
    portfolio_value: float = 100_000.0,
    num_simulations: int = 10_000,
    seed: Optional[int] = 42,
) -> Dict[str, object]:
    """Compute Expected Shortfall as the average loss in the tail beyond the VaR threshold."""
    series = _validate_var_inputs(returns, confidence_level, holding_period_days, portfolio_value)
    warnings: List[str] = []

    arr = series.to_numpy(dtype="float64")
    mu = float(np.mean(arr))
    sigma = float(np.std(arr, ddof=1))
    alpha = 1.0 - confidence_level
    sqrt_h = float(np.sqrt(holding_period_days))

    if method == "historical":
        threshold = float(np.percentile(arr, alpha * 100.0))
        tail = arr[arr <= threshold]
        tail_mean = float(np.mean(tail)) if len(tail) > 0 else threshold
        es_return = max(0.0, -tail_mean * sqrt_h)
        assumptions = "Empirical mean of returns at or below the historical VaR quantile."
    elif method == "parametric":
        z = float(norm.ppf(confidence_level))
        tail_factor = float(norm.pdf(z) / alpha)
        es_return = max(0.0, -(mu * holding_period_days - sigma * sqrt_h * tail_factor))
        assumptions = "Gaussian analytical Conditional Tail Expectation: -(mu*h - sigma*sqrt(h)*phi(z)/(1-alpha))."
    else:
        rng = np.random.default_rng(seed)
        draws = rng.normal(loc=mu, scale=sigma, size=(num_simulations, holding_period_days))
        horizon_returns = np.prod(1.0 + draws, axis=1) - 1.0
        threshold = float(np.percentile(horizon_returns, alpha * 100.0))
        tail = horizon_returns[horizon_returns <= threshold]
        tail_mean = float(np.mean(tail)) if len(tail) > 0 else threshold
        es_return = max(0.0, -tail_mean)
        assumptions = f"Monte Carlo tail average across {len(tail)} worst simulated paths ({num_simulations} total)."

    estimated_loss = portfolio_value * es_return
    return {
        "expected_shortfall_percent": round(es_return * 100.0, 4),
        "expected_shortfall_fraction": round(es_return, 6),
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
