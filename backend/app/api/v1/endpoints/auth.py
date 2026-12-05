"""Authentication endpoints backed by Supabase Auth."""

from fastapi import APIRouter, Depends, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.auth import (
    AuthSessionResponse,
    AuthUserSummary,
    LoginRequest,
    PasswordResetRequest,
    RefreshTokenRequest,
    RegisterRequest,
)
from app.schemas.common import ApiResponse
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=ApiResponse[AuthSessionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    description="Creates a user in Supabase Auth and provisions profile and default preferences.",
)
def register(
    payload: RegisterRequest,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AuthSessionResponse]:
    session = auth_service.register_user(settings, payload)
    return ApiResponse(data=session, message="User registered successfully")


@router.post(
    "/login",
    response_model=ApiResponse[AuthSessionResponse],
    summary="Authenticate user with email and password",
)
def login(
    payload: LoginRequest,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AuthSessionResponse]:
    session = auth_service.login_user(settings, payload)
    return ApiResponse(data=session, message="Authenticated successfully")


@router.post(
    "/refresh",
    response_model=ApiResponse[AuthSessionResponse],
    summary="Refresh an access token",
)
def refresh_token(
    payload: RefreshTokenRequest,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AuthSessionResponse]:
    session = auth_service.refresh_user_session(settings, payload)
    return ApiResponse(data=session, message="Session refreshed")


@router.post(
    "/logout",
    response_model=ApiResponse[dict[str, str]],
    summary="Logout current authenticated session",
)
def logout(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, str]]:
    result = auth_service.logout_user(settings, current_user)
    return ApiResponse(data=result)


@router.post(
    "/password-reset",
    response_model=ApiResponse[dict[str, str]],
    summary="Trigger password reset email",
)
def password_reset(
    payload: PasswordResetRequest,
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, str]]:
    result = auth_service.request_password_reset(settings, payload)
    return ApiResponse(data=result)


@router.get(
    "/me",
    response_model=ApiResponse[AuthUserSummary],
    summary="Get current authenticated user identity",
)
def get_me(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
) -> ApiResponse[AuthUserSummary]:
    return ApiResponse(
        data=AuthUserSummary(
            id=current_user.id,
            email=current_user.email,
            full_name=current_user.full_name,
            role=current_user.role,
        )
    )
