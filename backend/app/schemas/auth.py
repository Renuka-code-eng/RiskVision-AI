"""Authentication request and response schemas."""

from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    """User registration payload."""

    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=120)
    role: str = Field(
        default="analyst",
        pattern="^(analyst|portfolio_manager|researcher|investor)$",
    )


class LoginRequest(BaseModel):
    """Email/password login payload."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class RefreshTokenRequest(BaseModel):
    """Session refresh token payload."""

    refresh_token: str = Field(..., min_length=1)


class PasswordResetRequest(BaseModel):
    """Password reset email trigger payload."""

    email: EmailStr
    redirect_to: Optional[str] = None


class AuthUserSummary(BaseModel):
    """Safe authenticated user summary."""

    id: str
    email: str
    full_name: Optional[str] = None
    role: str = "authenticated"


class AuthSessionResponse(BaseModel):
    """Authentication session response returned on login/registration/refresh."""

    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    expires_in: Optional[int] = None
    email_confirmation_required: bool = False
    user: AuthUserSummary
