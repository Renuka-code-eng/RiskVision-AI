"""Authenticated user profile and preferences endpoints."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.users import (
    NotificationPreferencesResponse,
    NotificationPreferencesUpdateRequest,
    ProfileResponse,
    ProfileUpdateRequest,
    UserPreferencesResponse,
    UserPreferencesUpdateRequest,
)
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> UserService:
    return UserService(settings=settings, current_user=current_user)


@router.get("/me/profile", response_model=ApiResponse[ProfileResponse], summary="Get my profile")
def get_my_profile(svc: UserService = Depends(_service)) -> ApiResponse[ProfileResponse]:
    return ApiResponse(data=ProfileResponse(**svc.get_profile()))


@router.patch("/me/profile", response_model=ApiResponse[ProfileResponse], summary="Update my profile")
def update_my_profile(
    payload: ProfileUpdateRequest,
    svc: UserService = Depends(_service),
) -> ApiResponse[ProfileResponse]:
    return ApiResponse(data=ProfileResponse(**svc.update_profile(payload)), message="Profile updated")


@router.get(
    "/me/preferences",
    response_model=ApiResponse[UserPreferencesResponse],
    summary="Get my workspace preferences",
)
def get_my_preferences(svc: UserService = Depends(_service)) -> ApiResponse[UserPreferencesResponse]:
    return ApiResponse(data=UserPreferencesResponse(**svc.get_preferences()))


@router.patch(
    "/me/preferences",
    response_model=ApiResponse[UserPreferencesResponse],
    summary="Update my workspace preferences",
)
def update_my_preferences(
    payload: UserPreferencesUpdateRequest,
    svc: UserService = Depends(_service),
) -> ApiResponse[UserPreferencesResponse]:
    return ApiResponse(
        data=UserPreferencesResponse(**svc.update_preferences(payload)),
        message="Preferences updated",
    )


@router.get(
    "/me/notifications",
    response_model=ApiResponse[NotificationPreferencesResponse],
    summary="Get my notification preferences",
)
def get_my_notifications(
    svc: UserService = Depends(_service),
) -> ApiResponse[NotificationPreferencesResponse]:
    return ApiResponse(data=NotificationPreferencesResponse(**svc.get_notification_preferences()))


@router.patch(
    "/me/notifications",
    response_model=ApiResponse[NotificationPreferencesResponse],
    summary="Update my notification preferences",
)
def update_my_notifications(
    payload: NotificationPreferencesUpdateRequest,
    svc: UserService = Depends(_service),
) -> ApiResponse[NotificationPreferencesResponse]:
    return ApiResponse(
        data=NotificationPreferencesResponse(**svc.update_notification_preferences(payload)),
        message="Notification preferences updated",
    )
