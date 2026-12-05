"""Supabase client factories and lightweight connectivity verification."""

from typing import Any, Dict, Optional

import httpx
from supabase import Client, create_client

from app.core.config import Settings
from app.core.exceptions import ExternalServiceException


def is_supabase_configured(settings: Settings) -> bool:
    """Return True when Supabase URL and at least one API key are configured."""
    return bool(settings.SUPABASE_URL and (settings.effective_public_key or settings.effective_service_key))


def get_anon_supabase_client(settings: Settings) -> Client:
    """Create a Supabase client using the public publishable/anon key (enforces RLS)."""
    key = settings.effective_public_key
    if not settings.SUPABASE_URL or not key:
        raise ExternalServiceException("Supabase public client credentials are not configured")
    return create_client(settings.SUPABASE_URL, key)


def get_user_supabase_client(settings: Settings, access_token: str) -> Client:
    """Create a user-scoped Supabase client carrying the verified JWT for RLS enforcement."""
    client = get_anon_supabase_client(settings)
    client.postgrest.auth(access_token)
    return client


def get_admin_supabase_client(settings: Settings) -> Client:
    """Create a privileged server-side Supabase client (never expose to frontend)."""
    key = settings.effective_service_key
    if not settings.SUPABASE_URL or not key:
        raise ExternalServiceException("Supabase server-side secret credentials are not configured")
    return create_client(settings.SUPABASE_URL, key)


def get_supabase_client(settings: Settings) -> Optional[Client]:
    """Return a configured server-side or public Supabase client, or None if unconfigured."""
    key = settings.effective_service_key or settings.effective_public_key
    if not settings.SUPABASE_URL or not key:
        return None
    return create_client(settings.SUPABASE_URL, key)


def check_supabase_auth_health(settings: Settings, timeout_seconds: float = 3.0) -> Dict[str, Any]:
    """Probe the Supabase Auth health endpoint using the configured API key."""
    key = settings.effective_public_key or settings.effective_service_key
    if not settings.SUPABASE_URL or not key:
        return {
            "configured": False,
            "reachable": False,
            "project_id": settings.SUPABASE_PROJECT_ID or None,
            "url": settings.SUPABASE_URL or None,
            "detail": "Supabase credentials not configured",
        }

    health_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/health"
    try:
        response = httpx.get(
            health_url,
            headers={"apikey": key},
            timeout=timeout_seconds,
        )
        return {
            "configured": True,
            "reachable": response.status_code == 200,
            "project_id": settings.SUPABASE_PROJECT_ID or None,
            "url": settings.SUPABASE_URL,
            "status_code": response.status_code,
        }
    except httpx.HTTPError as exc:
        return {
            "configured": True,
            "reachable": False,
            "project_id": settings.SUPABASE_PROJECT_ID or None,
            "url": settings.SUPABASE_URL,
            "detail": str(exc),
        }
