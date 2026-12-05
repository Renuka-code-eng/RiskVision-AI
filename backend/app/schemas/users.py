"""User profile and preference schemas."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class ProfileResponse(BaseModel):
    """User profile record."""

    id: str
    email: str
    full_name: Optional[str] = None
    role: str
    organization: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProfileUpdateRequest(BaseModel):
    """Updatable user profile fields (ownership derived from JWT)."""

    full_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    organization: Optional[str] = Field(default=None, max_length=160)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserPreferencesResponse(BaseModel):
    """User workspace preference settings."""

    id: str
    user_id: str
    default_market: str
    default_currency: str
    theme: str
    default_timeframe: str
    sidebar_collapsed: bool
    created_at: datetime
    updated_at: datetime


class UserPreferencesUpdateRequest(BaseModel):
    """Updatable workspace preference fields."""

    default_market: Optional[str] = Field(default=None, pattern="^(IN|US|GLOBAL)$")
    default_currency: Optional[str] = Field(default=None, pattern="^(INR|USD|EUR|GBP)$")
    default_timeframe: Optional[str] = Field(default=None, pattern="^(1D|1W|1M|3M|6M|1Y|5Y)$")
    sidebar_collapsed: Optional[bool] = None


class NotificationPreferencesResponse(BaseModel):
    """User notification channel preferences."""

    id: str
    user_id: str
    email_alerts_enabled: bool
    in_app_alerts_enabled: bool
    price_alert_enabled: bool
    risk_threshold_alert_enabled: bool
    geopolitical_alert_enabled: bool
    climate_alert_enabled: bool
    daily_digest_enabled: bool
    created_at: datetime
    updated_at: datetime


class NotificationPreferencesUpdateRequest(BaseModel):
    """Updatable notification toggles."""

    email_alerts_enabled: Optional[bool] = None
    in_app_alerts_enabled: Optional[bool] = None
    price_alert_enabled: Optional[bool] = None
    risk_threshold_alert_enabled: Optional[bool] = None
    geopolitical_alert_enabled: Optional[bool] = None
    climate_alert_enabled: Optional[bool] = None
    daily_digest_enabled: Optional[bool] = None
