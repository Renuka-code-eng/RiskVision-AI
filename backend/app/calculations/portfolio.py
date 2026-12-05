"""Portfolio quantitative analytics: value, weighted returns, risk contribution, concentration, allocations."""

from typing import Dict, List, Optional, Sequence

import numpy as np
import pandas as pd

from app.calculations.beta import compute_beta
from app.calculations.drawdown import compute_drawdown
from app.calculations.expected_shortfall import compute_expected_shortfall
from app.calculations.sharpe import compute_sharpe_ratio
from app.calculations.validation import align_asset_return_matrix, validate_weights
from app.calculations.var import compute_var
from app.core.exceptions import AppException


def _group_allocation(
    positions: Sequence[Dict[str, object]],
    field: str,
    total_value: float,
) -> List[Dict[str, object]]:
    buckets: Dict[str, float] = {}
    for pos in positions:
        key = str(pos.get(field) or "Unspecified")
        val = float(pos.get("market_value", 0.0))  # type: ignore[arg-type]
        buckets[key] = buckets.get(key, 0.0) + val

    return [
        {
            "name": k,
            "value": round(v, 2),
            "weight_percent": round((v / total_value) * 100.0, 2) if total_value > 0 else 0.0,
        }
        for k, v in sorted(buckets.items(), key=lambda kv: kv[1], reverse=True)
    ]


def compute_portfolio_analytics(
    positions: Sequence[Dict[str, object]],
    returns_by_symbol: Dict[str, Sequence[float]],
    benchmark_returns: Optional[Sequence[float]] = None,
    risk_free_rate: float = 0.065,
    trading_periods_per_year: int = 252,
    confidence_level: float = 0.95,
) -> Dict[str, object]:
    """Compute portfolio valuation, risk metrics, allocations, concentration, and MRC/CRC."""
    if not positions:
        raise AppException("Portfolio positions cannot be empty", code="invalid_input")

    enriched_positions: List[Dict[str, object]] = []
    total_value = 0.0
    for pos in positions:
        qty = float(pos.get("quantity", 0.0))  # type: ignore[arg-type]
        price = float(pos.get("current_price", pos.get("average_buy_price", 0.0)))  # type: ignore[arg-type]
        mv = qty * price
        if mv < 0:
            raise AppException("Position market value cannot be negative", code="invalid_input")
        total_value += mv
        enriched_positions.append({**pos, "market_value": mv})

    if total_value <= 0:
        raise AppException("Total portfolio value must be greater than zero", code="invalid_input")

    symbols = [str(p["symbol"]) for p in enriched_positions]
    raw_weights = [float(p["market_value"]) / total_value for p in enriched_positions]  # type: ignore[arg-type]
    weights, weight_warnings = validate_weights(raw_weights)

    missing_symbols = [s for s in symbols if s not in returns_by_symbol]
    if missing_symbols:
        raise AppException(
            f"Missing return series for portfolio symbol(s): {', '.join(missing_symbols)}",
            code="missing_return_series",
        )

    series_map = {s: pd.Series(list(returns_by_symbol[s]), dtype="float64") for s in symbols}
    ret_df, align_warnings, coverage = align_asset_return_matrix(series_map)
    warnings = weight_warnings + align_warnings

    # Weighted portfolio return series
    ret_matrix = ret_df[symbols].to_numpy(dtype="float64")
    port_returns_arr = ret_matrix @ weights
    port_returns = pd.Series(port_returns_arr, index=ret_df.index)

    # Covariance & Risk Contributions
    cov_ann = (ret_df[symbols].cov(ddof=1) * trading_periods_per_year).to_numpy(dtype="float64")
    port_variance = float(weights.T @ cov_ann @ weights)
    port_vol = float(np.sqrt(max(0.0, port_variance)))

    if port_vol > 1e-12:
        mrc = (cov_ann @ weights) / port_vol
        crc = weights * mrc
        pct_rc = crc / port_vol
    else:
        mrc = np.zeros_like(weights)
        crc = np.zeros_like(weights)
        pct_rc = np.zeros_like(weights)
        warnings.append("Portfolio volatility is near zero; risk contributions set to 0.")

    risk_contributions = [
        {
            "symbol": sym,
            "weight_percent": round(float(weights[i] * 100.0), 2),
            "marginal_risk_contribution": round(float(mrc[i]), 6),
            "component_risk_contribution": round(float(crc[i]), 6),
            "risk_share_percent": round(float(pct_rc[i] * 100.0), 2),
        }
        for i, sym in enumerate(symbols)
    ]

    # Portfolio drawdown from synthetic wealth index
    wealth_index = (1.0 + port_returns).cumprod() * total_value
    dd_res = compute_drawdown(prices=wealth_index.tolist())

    sharpe_res = compute_sharpe_ratio(
        port_returns, risk_free_rate=risk_free_rate, trading_periods_per_year=trading_periods_per_year
    )
    warnings.extend(sharpe_res["warnings"])  # type: ignore[arg-type]

    beta_val: Optional[float] = None
    if benchmark_returns is not None and len(benchmark_returns) >= 2:
        beta_res = compute_beta(port_returns, pd.Series(list(benchmark_returns), dtype="float64"))
        beta_val = beta_res["beta"]  # type: ignore[assignment]
        warnings.extend(beta_res["warnings"])  # type: ignore[arg-type]

    var_hist = compute_var(
        port_returns_arr, method="historical", confidence_level=confidence_level, portfolio_value=total_value
    )
    es_hist = compute_expected_shortfall(
        port_returns_arr, method="historical", confidence_level=confidence_level, portfolio_value=total_value
    )

    hhi = float(np.sum(weights ** 2))
    top_weight_pct = float(np.max(weights) * 100.0)
    corr = ret_df[symbols].corr().fillna(0.0)

    return {
        "portfolio_value": round(total_value, 2),
        "weighted_total_return_percent": round(float(((1.0 + port_returns).prod() - 1.0) * 100.0), 4),
        "annualized_volatility_percent": round(port_vol * 100.0, 4),
        "sharpe_ratio": sharpe_res["sharpe_ratio"],
        "portfolio_beta": beta_val,
        "max_drawdown_percent": dd_res["max_drawdown_percent"],
        "var_percent": var_hist["var_percent"],
        "var_estimated_loss": var_hist["estimated_loss"],
        "expected_shortfall_percent": es_hist["expected_shortfall_percent"],
        "expected_shortfall_estimated_loss": es_hist["estimated_loss"],
        "concentration": {
            "herfindahl_index": round(hhi, 4),
            "effective_num_positions": round(1.0 / hhi, 2) if hhi > 0 else 0.0,
            "top_holding_weight_percent": round(top_weight_pct, 2),
        },
        "allocations": {
            "asset_class": _group_allocation(enriched_positions, "asset_class", total_value),
            "sector": _group_allocation(enriched_positions, "sector", total_value),
            "country": _group_allocation(enriched_positions, "country", total_value),
        },
        "risk_contributions": risk_contributions,
        "correlation": {
            "labels": symbols,
            "matrix": [[round(float(v), 4) for v in row] for row in corr.to_numpy()],
        },
        "observations": len(port_returns),
        "data_coverage": coverage,
        "warnings": warnings,
    }
