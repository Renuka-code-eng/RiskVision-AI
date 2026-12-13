"""Shared AI sanitization, caching, rate limiting, quota, and usage-logging primitives."""

from collections import deque
from datetime import datetime, timezone
import hashlib
import json
import logging
import re
import time
from typing import Deque, Dict, Optional, Tuple, Type, TypeVar

from pydantic import BaseModel

from app.core.config import Settings
from app.core.exceptions import AppException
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


class AICallMetadata(BaseModel):
    provider_name: str = "gemini"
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


def estimate_cost_usd(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    low = model.lower()
    if "gemini" in low and "flash" in low:
        return round((prompt_tokens * 0.10 + completion_tokens * 0.40) / 1_000_000.0, 6)
    if "gemini" in low:
        return round((prompt_tokens * 1.25 + completion_tokens * 5.00) / 1_000_000.0, 6)
    if "4o-mini" in low:
        return round((prompt_tokens * 0.15 + completion_tokens * 0.60) / 1_000_000.0, 6)
    return round((prompt_tokens * 2.50 + completion_tokens * 10.0) / 1_000_000.0, 6)


def make_ai_cache_key(model: str, namespace: str, schema_name: str, user_prompt: str) -> str:
    raw = f"{model}|{namespace}|{schema_name}|{user_prompt}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def get_cached_response(
    cache_key: str,
    response_model: Type[T],
    *,
    provider_name: str,
    model_name: str,
) -> Optional[Tuple[T, AICallMetadata]]:
    entry = _RESPONSE_CACHE.get(cache_key)
    if not entry:
        return None
    expires_at, cached_payload = entry
    if time.monotonic() >= expires_at:
        _RESPONSE_CACHE.pop(cache_key, None)
        return None
    parsed = response_model.model_validate(cached_payload["data"])
    meta = AICallMetadata(
        provider_name=provider_name,
        model_name=model_name,
        prompt_tokens=0,
        completion_tokens=0,
        total_tokens=0,
        estimated_cost_usd=0.0,
        cached=True,
    )
    return parsed, meta


def set_cached_response(cache_key: str, parsed_obj: BaseModel) -> None:
    _RESPONSE_CACHE[cache_key] = (
        time.monotonic() + CACHE_TTL_SECONDS,
        {
            "cached_at": datetime.now(timezone.utc).isoformat(),
            "data": json.loads(parsed_obj.model_dump_json()),
        },
    )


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


def record_user_daily_tokens(user_id: Optional[str], total_tokens: int) -> None:
    if not user_id or total_tokens <= 0:
        return
    today = datetime.now(timezone.utc).date().isoformat()
    key = (user_id, today)
    _USER_DAILY_TOKENS[key] = _USER_DAILY_TOKENS.get(key, 0) + total_tokens


def log_usage_safe(
    settings: Settings,
    user_id: Optional[str],
    conversation_id: Optional[str],
    meta: AICallMetadata,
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
