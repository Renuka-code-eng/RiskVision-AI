"""Registry resolving active external data providers from environment settings."""

from typing import Dict

from app.core.config import Settings


class DataProviderRegistry:
    """Centralized catalog of configured external data provider slots."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def get_provider_status(self) -> Dict[str, Dict[str, object]]:
        """Report configured provider keys and credential readiness (never exposing keys)."""
        return {
            "market_data": {
                "provider": self.settings.MARKET_DATA_PROVIDER,
                "credentials_configured": bool(self.settings.MARKET_DATA_API_KEY),
                "target_phase": 3,
            },
            "news": {
                "provider": self.settings.NEWS_DATA_PROVIDER,
                "credentials_configured": bool(self.settings.NEWS_API_KEY),
                "target_phase": 5,
            },
            "climate": {
                "provider": self.settings.CLIMATE_DATA_PROVIDER,
                "credentials_configured": bool(self.settings.CLIMATE_DATA_API_KEY),
                "target_phase": 5,
            },
            "economic": {
                "provider": self.settings.ECONOMIC_DATA_PROVIDER,
                "credentials_configured": bool(self.settings.ECONOMIC_DATA_API_KEY),
                "target_phase": 3,
            },
            "ai": {
                "provider": "openai",
                "model": self.settings.OPENAI_MODEL,
                "credentials_configured": bool(self.settings.OPENAI_API_KEY),
                "target_phase": 6,
            },
        }
