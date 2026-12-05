"""Documented, configurable 0-100 multi-factor risk classification framework."""

from datetime import datetime, timezone
from typing import Dict, List, Optional

from pydantic import BaseModel

METHODOLOGY_VERSION = "1.0.0"

DEFAULT_WEIGHTS: Dict[str, float] = {
    "volatility": 0.30,      # Annualized volatility (%)
    "drawdown": 0.25,        # Max drawdown magnitude (%)
    "beta": 0.15,            # Market beta
    "leverage": 0.15,        # Debt-to-equity ratio
    "liquidity": 0.15,       # Illiquidity penalty (0-100)
}

# Normalization reference ranges: (min_low_risk, max_high_risk)
DEFAULT_BOUNDS: Dict[str, tuple[float, float]] = {
    "volatility": (10.0, 50.0),
    "drawdown": (5.0, 45.0),
    "beta": (0.5, 2.0),
    "leverage": (0.0, 2.5),
    "liquidity": (0.0, 100.0),
}


class RiskClassificationBand(BaseModel):
    score: float
    band_key: str
    band_label: str


def classify_risk_score(score: float) -> RiskClassificationBand:
    """Classify a 0-100 risk score into documented bands."""
    clamped = max(0.0, min(100.0, float(score)))
    rounded = round(clamped, 2)
    if rounded <= 20.0:
        return RiskClassificationBand(score=rounded, band_key="very_low", band_label="Very Low")
    if rounded <= 40.0:
        return RiskClassificationBand(score=rounded, band_key="low", band_label="Low")
    if rounded <= 60.0:
        return RiskClassificationBand(score=rounded, band_key="moderate", band_label="Moderate")
    if rounded <= 80.0:
        return RiskClassificationBand(score=rounded, band_key="high", band_label="High")
    return RiskClassificationBand(score=rounded, band_key="critical", band_label="Critical")


def _normalize(value: float, low: float, high: float) -> float:
    if high <= low:
        return 0.0
    return max(0.0, min(100.0, ((value - low) / (high - low)) * 100.0))


def compute_composite_risk_score(
    annualized_volatility_pct: Optional[float] = None,
    max_drawdown_magnitude_pct: Optional[float] = None,
    beta: Optional[float] = None,
    debt_to_equity: Optional[float] = None,
    illiquidity_score: Optional[float] = None,
    custom_weights: Optional[Dict[str, float]] = None,
) -> Dict[str, object]:
    """Compute a transparent, renormalized 0-100 risk score with missing-data handling."""
    weights = dict(custom_weights or DEFAULT_WEIGHTS)
    raw_inputs: Dict[str, Optional[float]] = {
        "volatility": annualized_volatility_pct,
        "drawdown": max_drawdown_magnitude_pct,
        "beta": beta,
        "leverage": debt_to_equity,
        "liquidity": illiquidity_score,
    }

    present_factors = {k: v for k, v in raw_inputs.items() if v is not None}
    warnings: List[str] = []

    if not present_factors:
        return {
            "score": None,
            "classification": None,
            "data_coverage": 0.0,
            "methodology_version": METHODOLOGY_VERSION,
            "assessed_at": datetime.now(timezone.utc).isoformat(),
            "warnings": ["No valid risk inputs supplied; score cannot be calculated."],
        }

    total_present_weight = sum(weights.get(k, 0.0) for k in present_factors)
    if total_present_weight <= 0:
        total_present_weight = float(len(present_factors))

    component_scores: Dict[str, Dict[str, float]] = {}
    weighted_sum = 0.0

    for key, val in present_factors.items():
        low, high = DEFAULT_BOUNDS[key]
        norm_val = _normalize(float(val), low, high)  # type: ignore[arg-type]
        eff_weight = weights.get(key, 0.0) / total_present_weight
        weighted_sum += norm_val * eff_weight
        component_scores[key] = {
            "raw_input": round(float(val), 4),  # type: ignore[arg-type]
            "normalized_0_100": round(norm_val, 2),
            "effective_weight": round(eff_weight, 4),
        }

    missing_keys = [k for k, v in raw_inputs.items() if v is None]
    if missing_keys:
        warnings.append(
            f"Missing input factor(s) ({', '.join(missing_keys)}); remaining factor weights renormalized."
        )

    coverage = round(len(present_factors) / len(raw_inputs), 4)
    band = classify_risk_score(weighted_sum)

    return {
        "score": band.score,
        "classification": band.band_label,
        "band_key": band.band_key,
        "components": component_scores,
        "data_coverage": coverage,
        "methodology_version": METHODOLOGY_VERSION,
        "methodology_notes": (
            "Weighted linear min-max normalization across available quantitative factors. "
            "No single composite score is universally objective across all asset classes."
        ),
        "assessed_at": datetime.now(timezone.utc).isoformat(),
        "warnings": warnings,
    }
