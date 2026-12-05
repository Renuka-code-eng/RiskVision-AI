"""Authentication service integrating Supabase Auth and user profile provisioning."""

from typing import Optional

from app.core.config import Settings
from app.core.exceptions import AppException, ConflictException, UnauthorizedException
from app.core.security import AuthenticatedUser
from app.database.supabase_client import (
    get_admin_supabase_client,
    get_anon_supabase_client,
    get_user_supabase_client,
)
from app.schemas.auth import (
    AuthSessionResponse,
    AuthUserSummary,
    LoginRequest,
    PasswordResetRequest,
    RefreshTokenRequest,
    RegisterRequest,
)


def _ensure_profile_records(
    settings: Settings,
    user_id: str,
    email: str,
    full_name: Optional[str],
    role: str = "analyst",
) -> None:
    """Idempotently ensure profile and default preference rows exist using server-side client."""
    admin = get_admin_supabase_client(settings)
    admin.table("profiles").upsert(
        {
            "id": user_id,
            "email": email,
            "full_name": full_name or "",
            "role": role,
        },
        on_conflict="id",
    ).execute()
    admin.table("user_preferences").upsert({"user_id": user_id}, on_conflict="user_id").execute()
    admin.table("notification_preferences").upsert(
        {"user_id": user_id}, on_conflict="user_id"
    ).execute()


def register_user(settings: Settings, payload: RegisterRequest) -> AuthSessionResponse:
    """Register a new user in Supabase Auth and provision profile records."""
    client = get_anon_supabase_client(settings)
    try:
        response = client.auth.sign_up(
            {
                "email": payload.email,
                "password": payload.password,
                "options": {
                    "data": {
                        "full_name": payload.full_name,
                        "role": payload.role,
                    }
                },
            }
        )
    except Exception as exc:
        msg = str(exc).lower()
        if "already registered" in msg or "already exists" in msg:
            raise ConflictException("An account with this email already exists") from exc
        raise AppException(f"Registration failed: {exc}") from exc

    user = getattr(response, "user", None)
    session = getattr(response, "session", None)
    if user is None or not getattr(user, "id", None):
        raise AppException("Registration could not be completed")

    _ensure_profile_records(
        settings=settings,
        user_id=str(user.id),
        email=str(getattr(user, "email", payload.email)),
        full_name=payload.full_name,
        role=payload.role,
    )

    return AuthSessionResponse(
        access_token=getattr(session, "access_token", None),
        refresh_token=getattr(session, "refresh_token", None),
        expires_in=getattr(session, "expires_in", None),
        email_confirmation_required=session is None,
        user=AuthUserSummary(
            id=str(user.id),
            email=str(getattr(user, "email", payload.email)),
            full_name=payload.full_name,
            role=payload.role,
        ),
    )


def login_user(settings: Settings, payload: LoginRequest) -> AuthSessionResponse:
    """Authenticate an existing user with email and password."""
    client = get_anon_supabase_client(settings)
    try:
        response = client.auth.sign_in_with_password(
            {"email": payload.email, "password": payload.password}
        )
    except Exception as exc:
        raise UnauthorizedException("Invalid email or password", code="invalid_credentials") from exc

    user = getattr(response, "user", None)
    session = getattr(response, "session", None)
    if user is None or session is None:
        raise UnauthorizedException("Invalid email or password", code="invalid_credentials")

    user_meta = getattr(user, "user_metadata", None) or {}
    return AuthSessionResponse(
        access_token=session.access_token,
        refresh_token=session.refresh_token,
        expires_in=getattr(session, "expires_in", None),
        email_confirmation_required=False,
        user=AuthUserSummary(
            id=str(user.id),
            email=str(getattr(user, "email", payload.email)),
            full_name=user_meta.get("full_name"),
            role=str(user_meta.get("role") or "analyst"),
        ),
    )


def refresh_user_session(settings: Settings, payload: RefreshTokenRequest) -> AuthSessionResponse:
    """Exchange a valid refresh token for a new access token."""
    client = get_anon_supabase_client(settings)
    try:
        response = client.auth.refresh_session(payload.refresh_token)
    except Exception as exc:
        raise UnauthorizedException(
            "Refresh token is invalid or expired", code="invalid_refresh_token"
        ) from exc

    user = getattr(response, "user", None)
    session = getattr(response, "session", None)
    if user is None or session is None:
        raise UnauthorizedException(
            "Refresh token is invalid or expired", code="invalid_refresh_token"
        )

    user_meta = getattr(user, "user_metadata", None) or {}
    return AuthSessionResponse(
        access_token=session.access_token,
        refresh_token=session.refresh_token,
        expires_in=getattr(session, "expires_in", None),
        email_confirmation_required=False,
        user=AuthUserSummary(
            id=str(user.id),
            email=str(getattr(user, "email", "")),
            full_name=user_meta.get("full_name"),
            role=str(user_meta.get("role") or "analyst"),
        ),
    )


def logout_user(settings: Settings, current_user: AuthenticatedUser) -> dict[str, str]:
    """Revoke the current user session."""
    client = get_user_supabase_client(settings, current_user.access_token)
    try:
        client.auth.sign_out()
    except Exception:
        # Even if upstream session was already revoked, return clean logout confirmation
        pass
    return {"message": "Logged out successfully"}


def request_password_reset(settings: Settings, payload: PasswordResetRequest) -> dict[str, str]:
    """Send a password recovery email via Supabase Auth."""
    client = get_anon_supabase_client(settings)
    options = {"redirect_to": payload.redirect_to} if payload.redirect_to else {}
    try:
        client.auth.reset_password_for_email(payload.email, options)
    except Exception as exc:
        raise AppException(f"Unable to initiate password reset: {exc}") from exc
    return {"message": "If an account exists for that email, a password reset link has been sent."}
