"""Platform metadata and data provider readiness endpoints."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, verify_bearer_token
from app.integrations.registry import DataProviderRegistry
from app.schemas.common import ApiResponse
from app.schemas.health import ModulesRegistryResponse
from app.services.health_service import get_modules_registry
from app.services.intelligence_service import persist_intelligence_to_supabase

router = APIRouter(prefix="/meta", tags=["Platform Metadata"])


@router.get(
    "/modules",
    response_model=ModulesRegistryResponse,
    summary="List platform modules",
)
def read_modules(
    settings: Settings = Depends(get_settings),
) -> ModulesRegistryResponse:
    """Return the platform module registry and rollout phases."""
    return get_modules_registry(settings)


@router.get(
    "/providers",
    response_model=ApiResponse[dict[str, dict[str, object]]],
    summary="List configured external data provider slots",
)
def read_providers(
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, dict[str, object]]]:
    """Return provider-independent integration readiness status without exposing credentials."""
    registry = DataProviderRegistry(settings)
    return ApiResponse(data=registry.get_provider_status())


@router.post(
    "/ingest",
    response_model=ApiResponse[dict[str, int]],
    summary="Run normalized intelligence ingestion into Supabase PostgreSQL",
)
def trigger_intelligence_ingestion(
    _current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[dict[str, int]]:
    """Persist deduplicated news, global events, and country risks into Supabase."""
    summary = persist_intelligence_to_supabase(settings)
    return ApiResponse(data=summary, message="Intelligence ingestion completed")
