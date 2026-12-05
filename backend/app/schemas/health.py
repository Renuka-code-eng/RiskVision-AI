"""Health and platform metadata schemas."""

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel


class SubsystemStatus(BaseModel):
    """Status summary for each backend subsystem."""

    api: str
    database: str
    quantitative_engine: str
    ai_engine: str


class SupabaseStatus(BaseModel):
    """Supabase project connection status."""

    configured: bool
    reachable: bool
    project_id: Optional[str] = None
    url: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response payload."""

    status: str
    service: str
    version: str
    environment: str
    timestamp: datetime
    subsystems: SubsystemStatus
    supabase: SupabaseStatus


class ModuleItem(BaseModel):
    """Navigation module metadata item."""

    key: str
    label: str
    category: str
    route: str
    target_phase: int
    status: str


class ModulesRegistryResponse(BaseModel):
    """List of planned platform modules and their rollout phase."""

    phase: str
    modules: List[ModuleItem]
    counts_by_status: Dict[str, int]
