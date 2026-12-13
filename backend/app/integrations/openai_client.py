"""Server-side OpenAI ChatGPT API client (preserved for AI_PROVIDER=openai fallback/testing)."""

import logging
import time
from typing import Optional, Tuple, Type, TypeVar

from openai import (
    APIConnectionError,
    APIError,
    APITimeoutError,
    AuthenticationError,
    BadRequestError,
    OpenAI,
    PermissionDeniedError,
    RateLimitError,
)
from pydantic import BaseModel

from app.core.config import Settings
from app.core.exceptions import ExternalServiceException
from app.integrations.ai_common import (
    AICallMetadata,
    CACHE_TTL_SECONDS,
    DAILY_TOKEN_QUOTA_PER_USER,
    MAX_REQUESTS_PER_MINUTE,
    _RESPONSE_CACHE,
    _USER_DAILY_TOKENS,
    _USER_REQUEST_TIMESTAMPS,
    check_user_rate_limit,
    estimate_cost_usd as _estimate_cost_usd,
    get_cached_response,
    log_usage_safe as _log_usage_safe,
    make_ai_cache_key,
    record_user_daily_tokens as _record_user_daily_tokens,
    sanitize_untrusted_text,
    set_cached_response,
)

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)

# Backward-compatible type alias preserved for existing imports/tests
OpenAICallMetadata = AICallMetadata


class OpenAIServiceClient:
    """Encapsulates OpenAI API calls with structured output parsing, retries, caching, and safety."""

    provider_name = "openai"

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        if not settings.OPENAI_API_KEY:
            raise ExternalServiceException(
                "OPENAI_API_KEY is not configured on the backend server",
                code="openai_not_configured",
                status_code=401,
                retryable=False,
            )
        self.client = OpenAI(
            api_key=settings.OPENAI_API_KEY,
            timeout=35.0,
            max_retries=2,
        )
        self.model = settings.OPENAI_MODEL or "gpt-4o-mini"

    def generate_structured(
        self,
        *,
        namespace: str,
        system_prompt: str,
        user_prompt: str,
        response_model: Type[T],
        user_id: Optional[str] = None,
        conversation_id: Optional[str] = None,
        use_cache: bool = True,
        temperature: float = 0.2,
    ) -> Tuple[T, AICallMetadata]:
        """Execute a structured OpenAI completion validated against response_model."""
        if user_id:
            check_user_rate_limit(user_id)

        cache_key = make_ai_cache_key(self.model, namespace, response_model.__name__, user_prompt)
        if use_cache:
            cached = get_cached_response(
                cache_key,
                response_model,
                provider_name=self.provider_name,
                model_name=self.model,
            )
            if cached is not None:
                return cached

        last_err: Optional[Exception] = None
        for attempt in range(3):
            try:
                completion = self.client.chat.completions.parse(
                    model=self.model,
                    temperature=temperature,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    response_format=response_model,
                )
                message = completion.choices[0].message
                parsed_obj = message.parsed
                if parsed_obj is None:
                    if message.content:
                        parsed_obj = response_model.model_validate_json(message.content)
                    else:
                        raise ExternalServiceException(
                            "OpenAI returned an empty structured response",
                            code="openai_empty_response",
                        )

                usage = completion.usage
                p_tok = int(getattr(usage, "prompt_tokens", 0) or 0)
                c_tok = int(getattr(usage, "completion_tokens", 0) or 0)
                t_tok = int(getattr(usage, "total_tokens", p_tok + c_tok) or 0)

                meta = AICallMetadata(
                    provider_name=self.provider_name,
                    model_name=self.model,
                    prompt_tokens=p_tok,
                    completion_tokens=c_tok,
                    total_tokens=t_tok,
                    estimated_cost_usd=_estimate_cost_usd(self.model, p_tok, c_tok),
                    cached=False,
                )

                if use_cache:
                    set_cached_response(cache_key, parsed_obj)

                _record_user_daily_tokens(user_id, t_tok)
                _log_usage_safe(self.settings, user_id, conversation_id, meta, status_val="succeeded")
                return parsed_obj, meta

            except AuthenticationError as exc:
                raise ExternalServiceException(
                    "AI provider authentication failed. Verify server OPENAI_API_KEY configuration.",
                    code="AI_PROVIDER_AUTH_FAILED",
                    status_code=401,
                    retryable=False,
                ) from exc
            except PermissionDeniedError as exc:
                raise ExternalServiceException(
                    "AI provider rejected permissions for the configured model or project.",
                    code="AI_PROVIDER_FORBIDDEN",
                    status_code=403,
                    retryable=False,
                ) from exc
            except BadRequestError as exc:
                raise ExternalServiceException(
                    f"AI provider rejected request parameters: {exc.message}",
                    code="AI_INVALID_REQUEST",
                    status_code=422,
                    retryable=False,
                ) from exc
            except RateLimitError as exc:
                last_err = exc
                err_msg = str(exc).lower()
                if "insufficient_quota" in err_msg or "credit_balance_exhausted" in err_msg or "billing" in err_msg:
                    raise ExternalServiceException(
                        "AI analysis is temporarily unavailable because the configured OpenAI provider has exhausted its API billing quota.",
                        code="AI_PROVIDER_QUOTA_EXHAUSTED",
                        status_code=429,
                        retryable=False,
                    ) from exc
                time.sleep(1.2 * (attempt + 1))
            except APITimeoutError as exc:
                last_err = exc
                time.sleep(0.8 * (attempt + 1))
            except APIConnectionError as exc:
                last_err = exc
                time.sleep(0.8 * (attempt + 1))
            except APIError as exc:
                _log_usage_safe(
                    self.settings,
                    user_id,
                    conversation_id,
                    AICallMetadata(
                        provider_name=self.provider_name,
                        model_name=self.model,
                        prompt_tokens=0,
                        completion_tokens=0,
                        total_tokens=0,
                        estimated_cost_usd=0.0,
                    ),
                    status_val="failed",
                )
                raise ExternalServiceException(
                    "AI provider returned an upstream error.",
                    code="AI_UPSTREAM_ERROR",
                    status_code=502,
                    retryable=True,
                ) from exc

        if isinstance(last_err, APITimeoutError):
            raise ExternalServiceException(
                "AI provider request timed out before completion.",
                code="AI_PROVIDER_TIMEOUT",
                status_code=504,
                retryable=True,
            )
        if isinstance(last_err, APIConnectionError):
            raise ExternalServiceException(
                "AI provider is temporarily unreachable.",
                code="AI_PROVIDER_UNAVAILABLE",
                status_code=503,
                retryable=True,
            )
        if isinstance(last_err, RateLimitError):
            raise ExternalServiceException(
                "AI provider rate limit exceeded. Please retry shortly.",
                code="AI_PROVIDER_RATE_LIMITED",
                status_code=429,
                retryable=True,
            )

        raise ExternalServiceException(
            "AI provider failed after retries.",
            code="AI_PROVIDER_UNAVAILABLE",
            status_code=503,
            retryable=True,
        )
