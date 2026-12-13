"""Provider-selectable AI client factory (defaults to Google Gemini; preserves OpenAI switchability)."""

from typing import Union

from app.core.config import Settings
from app.core.exceptions import ExternalServiceException
from app.integrations.gemini_client import GeminiServiceClient
from app.integrations.openai_client import OpenAIServiceClient

AIServiceClient = Union[GeminiServiceClient, OpenAIServiceClient]


def get_ai_client(settings: Settings) -> AIServiceClient:
    """Return configured AI client instance (`gemini` by default, `openai` optionally)."""
    provider = (settings.AI_PROVIDER or "gemini").strip().lower()
    if provider == "gemini":
        return GeminiServiceClient(settings)
    if provider == "openai":
        return OpenAIServiceClient(settings)
    raise ExternalServiceException(
        f"Unsupported AI_PROVIDER '{settings.AI_PROVIDER}'. Supported values: 'gemini', 'openai'.",
        code="AI_PROVIDER_UNSUPPORTED",
        status_code=422,
        retryable=False,
    )
