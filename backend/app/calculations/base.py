"""Quantitative financial risk calculation interfaces (implemented in Phases 3-4)."""

from pydantic import BaseModel


class CalculationMethodology(BaseModel):
    """Metadata describing the documented methodology behind a risk calculation."""

    name: str
    version: str
    lookback_days: int
    confidence_level: float | None = None
    assumptions: str
