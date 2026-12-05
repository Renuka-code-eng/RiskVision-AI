"""Sharpe ratio calculation using annualized excess return and volatility."""

from typing import Dict, List, Optional

import numpy as np
import pandas as pd


def compute_sharpe_ratio(
    returns: pd.Series,
    risk_free_rate: float = 0.065,
    trading_periods_per_year: int = 252,
) -> Dict[str, object]:
    """Compute (Annualized Return - Risk-Free Rate) / Annualized Volatility."""
    clean = returns.replace([np.inf, -np.inf], np.nan).dropna()
    warnings: List[str] = []

    if len(clean) < 2:
        warnings.append("Fewer than 2 return observations; Sharpe ratio is undefined.")
        return {
            "sharpe_ratio": None,
            "annualized_return": 0.0,
            "annualized_volatility": 0.0,
            "risk_free_rate": risk_free_rate,
            "warnings": warnings,
        }

    mean_period = float(clean.mean())
    std_period = float(clean.std(ddof=1))
    ann_return = mean_period * trading_periods_per_year
    ann_vol = std_period * float(np.sqrt(trading_periods_per_year))

    if ann_vol <= 1e-12:
        warnings.append("Return volatility is zero; Sharpe ratio is undefined.")
        sharpe: Optional[float] = None
    else:
        sharpe = round(float((ann_return - risk_free_rate) / ann_vol), 6)

    return {
        "sharpe_ratio": sharpe,
        "annualized_return": round(ann_return, 6),
        "annualized_volatility": round(ann_vol, 6),
        "risk_free_rate": risk_free_rate,
        "trading_periods_per_year": trading_periods_per_year,
        "warnings": warnings,
    }
