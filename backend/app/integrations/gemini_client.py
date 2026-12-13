"""Server-side Google Gemini API client using official google-genai SDK."""

import logging
import time
from typing import Optional, Tuple, Type, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
import httpx
from pydantic import BaseModel, ValidationError

from app.core.config import Settings
from app.core.exceptions import ExternalServiceException
from app.integrations.ai_common import (
    AICallMetadata,
    check_user_rate_limit,
    estimate_cost_usd,
    get_cached_response,
    log_usage_safe,
    make_ai_cache_key,
    record_user_daily_tokens,
    set_cached_response,
)

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


class GeminiServiceClient:
    """Encapsulates Google Gemini API calls with structured output validation, retries, and safety."""

    provider_name = "gemini"

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        if not settings.GEMINI_API_KEY:
            raise ExternalServiceException(
                "GEMINI_API_KEY is not configured on the backend server",
                code="AI_PROVIDER_AUTH_FAILED",
                status_code=401,
                retryable=False,
            )
        self.client = genai.Client(
            api_key=settings.GEMINI_API_KEY,
            http_options=types.HttpOptions(timeout=90_000),
        )
        self.model = settings.GEMINI_MODEL or "gemini-3.8-flash"

    def _map_api_error(self, exc: genai_errors.APIError) -> ExternalServiceException:
        code_num = int(getattr(exc, "code", 0) or 0)
        status_str = str(getattr(exc, "status", "") or "").upper()
        msg_low = str(getattr(exc, "message", None) or exc).lower()

        if (
            code_num == 401
            or status_str == "UNAUTHENTICATED"
            or "api_key_invalid" in msg_low
            or "api key not valid" in msg_low
            or "invalid api key" in msg_low
        ):
            return ExternalServiceException(
                "Gemini API authentication failed. Verify server GEMINI_API_KEY configuration.",
                code="AI_PROVIDER_AUTH_FAILED",
                status_code=401,
                retryable=False,
            )

        if code_num == 403 or status_str == "PERMISSION_DENIED":
            return ExternalServiceException(
                "Gemini API rejected permissions for the configured key or model.",
                code="AI_PROVIDER_FORBIDDEN",
                status_code=403,
                retryable=False,
            )

        if (
            code_num == 404
            or status_str == "NOT_FOUND"
            or "not found" in msg_low
            or "not supported for generatecontent" in msg_low
        ):
            return ExternalServiceException(
                f"Configured Gemini model '{self.model}' is unavailable or unsupported.",
                code="AI_MODEL_UNAVAILABLE",
                status_code=503,
                retryable=False,
            )

        if code_num == 400 or status_str == "INVALID_ARGUMENT":
            return ExternalServiceException(
                "Gemini API rejected the structured generation request parameters.",
                code="AI_INVALID_REQUEST",
                status_code=422,
                retryable=False,
            )

        if code_num == 429 or status_str == "RESOURCE_EXHAUSTED":
            if "billing" in msg_low or "exceeded your current quota" in msg_low or "plan" in msg_low:
                return ExternalServiceException(
                    "AI analysis is temporarily unavailable because the configured Gemini API quota is exhausted.",
                    code="AI_PROVIDER_QUOTA_EXHAUSTED",
                    status_code=429,
                    retryable=False,
                )
            return ExternalServiceException(
                "Gemini API rate limit exceeded. Please retry shortly.",
                code="AI_PROVIDER_RATE_LIMITED",
                status_code=429,
                retryable=True,
            )

        if code_num == 504 or status_str == "DEADLINE_EXCEEDED" or "timeout" in msg_low:
            return ExternalServiceException(
                "Gemini API request timed out before completion.",
                code="AI_PROVIDER_TIMEOUT",
                status_code=504,
                retryable=True,
            )

        if code_num in (500, 503) or status_str in ("UNAVAILABLE", "INTERNAL"):
            return ExternalServiceException(
                "Gemini API service is temporarily unavailable.",
                code="AI_PROVIDER_UNAVAILABLE",
                status_code=503,
                retryable=True,
            )

        return ExternalServiceException(
            "Gemini API returned an upstream error.",
            code="AI_UPSTREAM_ERROR",
            status_code=502,
            retryable=True,
        )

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
        """Execute a structured Gemini completion validated against response_model."""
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

        config_kwargs = {
            "system_instruction": system_prompt,
            "response_mime_type": "application/json",
            "response_schema": response_model,
            "temperature": temperature,
        }
        if "flash" in self.model.lower():
            config_kwargs["thinking_config"] = types.ThinkingConfig(thinking_budget=0)

        last_err: Optional[ExternalServiceException] = None
        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(**config_kwargs),
                )

                parsed_raw = getattr(response, "parsed", None)
                if parsed_raw is not None:
                    if isinstance(parsed_raw, response_model):
                        parsed_obj = parsed_raw
                    else:
                        parsed_obj = response_model.model_validate(parsed_raw)
                else:
                    text_out = getattr(response, "text", None)
                    if not text_out:
                        raise ExternalServiceException(
                            "Gemini returned an empty structured response",
                            code="AI_EMPTY_RESPONSE",
                            status_code=502,
                            retryable=True,
                        )
                    parsed_obj = response_model.model_validate_json(text_out)

                usage = getattr(response, "usage_metadata", None)
                p_tok = int(getattr(usage, "prompt_token_count", 0) or 0)
                c_tok = int(getattr(usage, "candidates_token_count", 0) or 0)
                t_tok = int(getattr(usage, "total_token_count", p_tok + c_tok) or 0)

                meta = AICallMetadata(
                    provider_name=self.provider_name,
                    model_name=self.model,
                    prompt_tokens=p_tok,
                    completion_tokens=c_tok,
                    total_tokens=t_tok,
                    estimated_cost_usd=estimate_cost_usd(self.model, p_tok, c_tok),
                    cached=False,
                )

                if use_cache:
                    set_cached_response(cache_key, parsed_obj)

                record_user_daily_tokens(user_id, t_tok)
                log_usage_safe(self.settings, user_id, conversation_id, meta, status_val="succeeded")
                return parsed_obj, meta

            except ExternalServiceException as exc:
                if not exc.retryable:
                    raise
                last_err = exc
                time.sleep(0.8 * (attempt + 1))

            except ValidationError as exc:
                raise ExternalServiceException(
                    f"Gemini response failed schema validation: {exc}",
                    code="AI_INVALID_SCHEMA",
                    status_code=502,
                    retryable=False,
                ) from exc

            except genai_errors.APIError as exc:
                mapped = self._map_api_error(exc)
                if not mapped.retryable:
                    log_usage_safe(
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
                    raise mapped from exc
                last_err = mapped
                time.sleep(1.0 * (attempt + 1))

            except (httpx.TimeoutException, TimeoutError) as exc:
                last_err = ExternalServiceException(
                    "Gemini API request timed out before completion.",
                    code="AI_PROVIDER_TIMEOUT",
                    status_code=504,
                    retryable=True,
                )
                time.sleep(0.8 * (attempt + 1))

            except httpx.HTTPError as exc:
                last_err = ExternalServiceException(
                    f"Gemini API network error: {exc}",
                    code="AI_PROVIDER_UNAVAILABLE",
                    status_code=503,
                    retryable=True,
                )
                time.sleep(0.8 * (attempt + 1))

        if last_err is not None:
            log_usage_safe(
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
            raise last_err

        raise ExternalServiceException(
            "Gemini API request failed.",
            code="AI_PROVIDER_UNAVAILABLE",
            status_code=503,
            retryable=True,
        )
