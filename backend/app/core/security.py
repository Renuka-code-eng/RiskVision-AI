"""Authentication and JWT verification dependencies using Supabase Auth."""

from typing import Any, Dict, Optional

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedException
from app.database.supabase_client import get_anon_supabase_client

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    """Verified user identity derived from a validated Supabase JWT."""

    id: str
    email: str
    full_name: Optional[str] = None
    role: str = "authenticated"
    access_token: str
    app_metadata: Dict[str, Any] = {}


def verify_bearer_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Validate Bearer JWT with Supabase Auth and return the authenticated user."""
    if credentials is None or not credentials.credentials:
        raise UnauthorizedException("Missing Authorization Bearer token", code="missing_token")

    token = credentials.credentials.strip()
    client = get_anon_supabase_client(settings)

    try:
        user_response = client.auth.get_user(token)
    except Exception as exc:
        msg = str(exc).lower()
        if "expired" in msg:
            raise UnauthorizedException("Session token has expired", code="token_expired") from exc
        raise UnauthorizedException("Invalid or expired authentication token", code="invalid_token") from exc

    user = getattr(user_response, "user", None)
    if user is None or not getattr(user, "id", None):
        raise UnauthorizedException("Unable to verify user identity from token", code="invalid_token")

    user_meta = getattr(user, "user_metadata", None) or {}
    app_meta = getattr(user, "app_metadata", None) or {}

    return AuthenticatedUser(
        id=str(user.id),
        email=str(getattr(user, "email", "") or ""),
        full_name=user_meta.get("full_name"),
        role=str(getattr(user, "role", "authenticated") or "authenticated"),
        access_token=token,
        app_metadata=app_meta,
    )


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> Optional[AuthenticatedUser]:
    """Return authenticated user if a valid token is provided, otherwise None."""
    if credentials is None or not credentials.credentials:
        return None
    return verify_bearer_token(credentials=credentials, settings=settings)
