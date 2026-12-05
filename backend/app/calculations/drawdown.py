"""Maximum drawdown, running peak, drawdown series, and recovery duration analytics."""

from typing import Dict, Optional, Sequence

import pandas as pd

from app.calculations.validation import clean_price_series


def compute_drawdown(
    prices: Sequence[float],
    timestamps: Optional[Sequence[str]] = None,
) -> Dict[str, object]:
    """Compute running peak, drawdown series, max drawdown, dates, and recovery duration."""
    series, warnings, coverage = clean_price_series(prices=prices, timestamps=timestamps)

    running_peak = series.cummax()
    dd_series = (series - running_peak) / running_peak

    trough_idx = dd_series.idxmin()
    max_dd = float(dd_series.loc[trough_idx])

    # Peak before or at the trough
    prior_series = series.loc[:trough_idx]
    peak_idx = prior_series.idxmax()
    peak_value = float(series.loc[peak_idx])

    # First recovery date after trough where price >= prior peak
    post_trough = series.loc[trough_idx:]
    recovered = post_trough[post_trough >= peak_value]
    # Exclude the trough point itself if max_dd == 0
    if max_dd < 0 and len(recovered) > 0:
        recovery_idx = recovered.index[0]
        if isinstance(series.index, pd.DatetimeIndex):
            recovery_duration = int((recovery_idx - peak_idx).days)
            recovery_date_str: Optional[str] = recovery_idx.date().isoformat()
        else:
            recovery_duration = int(series.index.get_loc(recovery_idx) - series.index.get_loc(peak_idx))
            recovery_date_str = str(recovery_idx)
    else:
        recovery_idx = None
        recovery_duration = None
        recovery_date_str = None
        if max_dd < 0:
            warnings.append("Price series has not yet recovered to the pre-drawdown peak.")

    def _fmt_idx(val: object) -> str:
        if isinstance(val, pd.Timestamp):
            return val.date().isoformat()
        return str(val)

    return {
        "max_drawdown": round(max_dd, 6),
        "max_drawdown_percent": round(max_dd * 100.0, 4),
        "drawdown_magnitude_percent": round(abs(max_dd) * 100.0, 4),
        "drawdown_start_date": _fmt_idx(peak_idx),
        "trough_date": _fmt_idx(trough_idx),
        "recovery_date": recovery_date_str,
        "recovery_duration_periods": recovery_duration,
        "running_peak": [round(float(x), 4) for x in running_peak.tolist()],
        "drawdown_series": [round(float(x), 6) for x in dd_series.tolist()],
        "observations": len(series),
        "data_coverage": coverage,
        "warnings": warnings,
    }
