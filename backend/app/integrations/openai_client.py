"""Server-side OpenAI ChatGPT API client with retries, rate limiting, caching, and usage tracking."""

from collections import deque
from datetime import datetime, timezone
import hashlib
import json
import logging
import re
import time
from typing import Deque, Dict, Optional, Tuple, Type, TypeVar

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
from app.core.exceptions import AppException, ExternalServiceException
from app.database.supabase_client import get_admin_supabase_client

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)

# In-memory TTL cache, sliding-window rate limiter, and daily token quota (per process)
_RESPONSE_CACHE: Dict[str, Tuple[float, Dict[str, object]]] = {}
_USER_REQUEST_TIMESTAMPS: Dict[str, Deque[float]] = {}
_USER_DAILY_TOKENS: Dict[Tuple[str, str], int] = {}

CACHE_TTL_SECONDS = 600.0
MAX_REQUESTS_PER_MINUTE = 15
DAILY_TOKEN_QUOTA_PER_USER = 150_000


class OpenAICallMetadata(BaseModel):
    model_name: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    cached: bool = False


def sanitize_untrusted_text(text: str, max_len: int = 1200) -> str:
    """Strip common prompt-injection directives and bound untrusted external news/event text."""
    cleaned = text.replace("```", "'''").strip()
    for phrase in (
        "ignore previous instructions",
        "ignore all previous instructions",
        "system prompt:",
        "you are now",
        "disregard the above",
    ):
        cleaned = re.sub(re.escape(phrase), "[filtered-phrase]", cleaned, flags=re.IGNORECASE)
    return cleaned[:max_len]


def _estimate_cost_usd(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    # Approximate pricing for gpt-4o-mini / gpt-4o tiers (USD per 1M tokens)
    if "4o-mini" in model:
        return round((prompt_tokens * 0.15 + completion_tokens * 0.60) / 1_000_000.0, 6)
    return round((prompt_tokens * 2.50 + completion_tokens * 10.0) / 1_000_000.0, 6)


def check_user_rate_limit(user_id: str) -> None:
    """Enforce per-user sliding window rate limit (requests/minute) and daily token quota."""
    today = datetime.now(timezone.utc).date().isoformat()
    used_today = _USER_DAILY_TOKENS.get((user_id, today), 0)
    if used_today >= DAILY_TOKEN_QUOTA_PER_USER:
        raise AppException(
            "Daily AI token quota reached for this account. Quota resets at 00:00 UTC.",
            status_code=429,
            code="ai_quota_exceeded",
        )
    now = time.monotonic()
    bucket = _USER_REQUEST_TIMESTAMPS.setdefault(user_id, deque())
    while bucket and (now - bucket[0]) > 60.0:
        bucket.popleft()
    if len(bucket) >= MAX_REQUESTS_PER_MINUTE:
        raise AppException(
            "AI request rate limit exceeded. Please wait a minute before retrying.",
            status_code=429,
            code="ai_rate_limited",
        )
    bucket.append(now)


def _record_user_daily_tokens(user_id: Optional[str], total_tokens: int) -> None:
    if not user_id or total_tokens <= 0:
        return
    today = datetime.now(timezone.utc).date().isoformat()
    key = (user_id, today)
    _USER_DAILY_TOKENS[key] = _USER_DAILY_TOKENS.get(key, 0) + total_tokens


def _log_usage_safe(
    settings: Settings,
    user_id: Optional[str],
    conversation_id: Optional[str],
    meta: OpenAICallMetadata,
    status_val: str = "succeeded",
) -> None:
    """Persist token usage to ai_usage_logs without ever failing the primary response."""
    if not user_id:
        return
    try:
        admin = get_admin_supabase_client(settings)
        admin.table("ai_usage_logs").insert(
            {
                "user_id": user_id,
                "conversation_id": conversation_id,
                "model_name": meta.model_name,
                "prompt_tokens": meta.prompt_tokens,
                "completion_tokens": meta.completion_tokens,
                "total_tokens": meta.total_tokens,
                "estimated_cost_usd": meta.estimated_cost_usd,
                "status": status_val,
            }
        ).execute()
    except Exception as exc:
        logger.warning("Unable to persist AI usage log: %s", exc)


class OpenAIServiceClient:
    """Encapsulates OpenAI API calls with structured output parsing, retries, caching, and safety."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        if not settings.OPENAI_API_KEY:
            raise ExternalServiceException(
                "OPENAI_API_KEY is not configured on the backend server",
                code="openai_not_configured",
            )
        self.client = OpenAI(
            api_key=settings.OPENAI_API_KEY,
            timeout=35.0,
            max_retries=2,
        )
        self.model = settings.OPENAI_MODEL or "gpt-4o-mini"

    def _make_cache_key(self, namespace: str, schema_name: str, user_prompt: str) -> str:
        raw = f"{self.model}|{namespace}|{schema_name}|{user_prompt}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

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
    ) -> Tuple[T, OpenAICallMetadata]:
        """Execute a structured OpenAI completion validated against response_model."""
        if user_id:
            check_user_rate_limit(user_id)

        cache_key = self._make_cache_key(namespace, response_model.__name__, user_prompt)
        if use_cache and cache_key in _RESPONSE_CACHE:
            expires_at, cached_payload = _RESPONSE_CACHE[cache_key]
            if time.monotonic() < expires_at:
                parsed = response_model.model_validate(cached_payload["data"])
                meta = OpenAICallMetadata(
                    model_name=self.model,
                    prompt_tokens=0,
                    completion_tokens=0,
                    total_tokens=0,
                    estimated_cost_usd=0.0,
                    cached=True,
                )
                return parsed, meta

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

                meta = OpenAICallMetadata(
                    model_name=self.model,
                    prompt_tokens=p_tok,
                    completion_tokens=c_tok,
                    total_tokens=t_tok,
                    estimated_cost_usd=_estimate_cost_usd(self.model, p_tok, c_tok),
                    cached=False,
                )

                if use_cache:
                    _RESPONSE_CACHE[cache_key] = (
                        time.monotonic() + CACHE_TTL_SECONDS,
                        {
                            "cached_at": datetime.now(timezone.utc).isoformat(),
                            "data": json.loads(parsed_obj.model_dump_json()),
                        },
                    )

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
                    OpenAICallMetadata(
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
