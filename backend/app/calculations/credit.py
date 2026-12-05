"""Credit Risk Analytics: Probability of Default (PD), LGD, EAD, and Expected Credit Loss (ECL)."""

from typing import Dict, List

from app.core.exceptions import AppException


def compute_expected_credit_loss(
    probability_of_default: float,
    loss_given_default: float,
    exposure_at_default: float,
    currency: str = "INR",
    pd_source: str = "estimated",
    lgd_source: str = "estimated",
    ead_source: str = "observed",
) -> Dict[str, object]:
    """Calculate ECL = PD * LGD * EAD with strict bounds validation and source labeling."""
    if not (0.0 <= probability_of_default <= 1.0):
        raise AppException("probability_of_default (PD) must be between 0 and 1", code="invalid_input")
    if not (0.0 <= loss_given_default <= 1.0):
        raise AppException("loss_given_default (LGD) must be between 0 and 1", code="invalid_input")
    if exposure_at_default < 0:
        raise AppException("exposure_at_default (EAD) must be non-negative", code="invalid_input")

    ecl = probability_of_default * loss_given_default * exposure_at_default
    warnings: List[str] = []
    if pd_source == "estimated" or lgd_source == "estimated":
        warnings.append(
            "PD and/or LGD are model-estimated inputs rather than observed market credit spreads."
        )

    return {
        "probability_of_default": round(probability_of_default, 6),
        "loss_given_default": round(loss_given_default, 6),
        "exposure_at_default": round(exposure_at_default, 2),
        "expected_credit_loss": round(ecl, 2),
        "expected_loss_rate_percent": round(probability_of_default * loss_given_default * 100.0, 4),
        "currency": currency,
        "input_provenance": {
            "pd": pd_source,
            "lgd": lgd_source,
            "ead": ead_source,
        },
        "formula": "ECL = PD * LGD * EAD",
        "warnings": warnings,
    }
