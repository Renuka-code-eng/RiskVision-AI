"""Political risk service delegating to verified live political/regulatory feeds."""

from app.services.geopolitical.geopolitical_service import fetch_real_political_and_geo_events

__all__ = ["fetch_real_political_and_geo_events"]
