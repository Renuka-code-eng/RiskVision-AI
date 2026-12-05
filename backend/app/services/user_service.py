"""User profile and preferences service strictly scoped to the authenticated user."""

from typing import Any, Dict

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.supabase_client import get_user_supabase_client
from app.repositories.base import BaseRepository
from app.schemas.users import (
    NotificationPreferencesUpdateRequest,
    ProfileUpdateRequest,
    UserPreferencesUpdateRequest,
)


class UserService:
    """Manages profile, workspace preferences, and notification settings for current_user."""

    def __init__(self, settings: Settings, current_user: AuthenticatedUser) -> None:
        self.user_id = current_user.id
        client = get_user_supabase_client(settings, current_user.access_token)
        self.profiles = BaseRepository(client, "profiles", {"created_at", "updated_at"})
        self.preferences = BaseRepository(client, "user_preferences", {"created_at", "updated_at"})
        self.notifications = BaseRepository(
            client, "notification_preferences", {"created_at", "updated_at"}
        )

    def get_profile(self) -> Dict[str, Any]:
        return self.profiles.get_by_id(self.user_id, id_column="id")

    def update_profile(self, payload: ProfileUpdateRequest) -> Dict[str, Any]:
        return self.profiles.update(
            self.user_id,
            payload.model_dump(exclude_none=True),
            id_column="id",
            owner_id=self.user_id,
            owner_column="id",
        )

    def get_preferences(self) -> Dict[str, Any]:
        return self.preferences.get_by_id(self.user_id, id_column="user_id")

    def update_preferences(self, payload: UserPreferencesUpdateRequest) -> Dict[str, Any]:
        return self.preferences.update(
            self.user_id,
            payload.model_dump(exclude_none=True),
            id_column="user_id",
            owner_id=self.user_id,
            owner_column="user_id",
        )

    def get_notification_preferences(self) -> Dict[str, Any]:
        return self.notifications.get_by_id(self.user_id, id_column="user_id")

    def update_notification_preferences(
        self, payload: NotificationPreferencesUpdateRequest
    ) -> Dict[str, Any]:
        return self.notifications.update(
            self.user_id,
            payload.model_dump(exclude_none=True),
            id_column="user_id",
            owner_id=self.user_id,
            owner_column="user_id",
        )
