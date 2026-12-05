"""Health and platform registry service."""

from datetime import datetime, timezone

from app.core.config import Settings
from app.database.supabase_client import check_supabase_auth_health
from app.schemas.health import (
    HealthResponse,
    ModuleItem,
    ModulesRegistryResponse,
    SubsystemStatus,
    SupabaseStatus,
)


def get_health_status(settings: Settings) -> HealthResponse:
    """Build current API health and subsystem readiness status."""
    sb = check_supabase_auth_health(settings)
    db_status = (
        f"connected:{sb['project_id'] or 'supabase'}"
        if sb["configured"] and sb["reachable"]
        else ("configured_unreachable" if sb["configured"] else "pending_phase_2")
    )

    return HealthResponse(
        status="healthy",
        service="riskvision-ai-backend",
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        subsystems=SubsystemStatus(
            api="operational",
            database=db_status,
            quantitative_engine="pending_phase_3",
            ai_engine="pending_phase_6",
        ),
        supabase=SupabaseStatus(
            configured=bool(sb["configured"]),
            reachable=bool(sb["reachable"]),
            project_id=sb.get("project_id"),
            url=sb.get("url"),
        ),
    )


def get_modules_registry(settings: Settings) -> ModulesRegistryResponse:
    """Return the structured navigation module registry for Phase 1."""
    modules = [
        ModuleItem(key="dashboard", label="Dashboard", category="Overview", route="/", target_phase=1, status="foundation"),
        ModuleItem(key="market-overview", label="Market Overview", category="Market Intelligence", route="/markets", target_phase=3, status="scaffolded"),
        ModuleItem(key="stock-analysis", label="Stock Analysis", category="Market Intelligence", route="/stocks", target_phase=3, status="scaffolded"),
        ModuleItem(key="portfolio-risk", label="Portfolio Risk", category="Market Intelligence", route="/portfolio-risk", target_phase=4, status="scaffolded"),
        ModuleItem(key="sector-analysis", label="Sector Analysis", category="Market Intelligence", route="/sectors", target_phase=7, status="scaffolded"),
        ModuleItem(key="market-risk", label="Market Risk", category="Risk Intelligence", route="/risk/market", target_phase=4, status="scaffolded"),
        ModuleItem(key="credit-risk", label="Credit Risk", category="Risk Intelligence", route="/risk/credit", target_phase=4, status="scaffolded"),
        ModuleItem(key="liquidity-risk", label="Liquidity Risk", category="Risk Intelligence", route="/risk/liquidity", target_phase=4, status="scaffolded"),
        ModuleItem(key="political-risk", label="Political Risk", category="Risk Intelligence", route="/risk/political", target_phase=5, status="scaffolded"),
        ModuleItem(key="climate-risk", label="Climate Risk", category="Risk Intelligence", route="/risk/climate", target_phase=5, status="scaffolded"),
        ModuleItem(key="geopolitical-risk", label="Geopolitical Risk", category="Risk Intelligence", route="/risk/geopolitical", target_phase=5, status="scaffolded"),
        ModuleItem(key="company-risk", label="Company Risk", category="Risk Intelligence", route="/risk/company", target_phase=5, status="scaffolded"),
        ModuleItem(key="global-news", label="Global News & Events", category="Intelligence", route="/news", target_phase=5, status="scaffolded"),
        ModuleItem(key="ai-risk", label="AI Risk Intelligence", category="Intelligence", route="/ai-intelligence", target_phase=6, status="scaffolded"),
        ModuleItem(key="scenario-analysis", label="Scenario Analysis", category="Intelligence", route="/scenarios", target_phase=7, status="scaffolded"),
        ModuleItem(key="stress-testing", label="Stress Testing", category="Intelligence", route="/stress-testing", target_phase=7, status="scaffolded"),
        ModuleItem(key="risk-reports", label="Risk Reports", category="Reporting", route="/reports", target_phase=8, status="scaffolded"),
        ModuleItem(key="watchlist", label="Watchlist", category="Reporting", route="/watchlist", target_phase=8, status="scaffolded"),
        ModuleItem(key="alerts", label="Alerts & Notifications", category="Reporting", route="/alerts", target_phase=8, status="scaffolded"),
        ModuleItem(key="settings", label="Settings", category="System", route="/settings", target_phase=2, status="scaffolded"),
    ]
    counts: dict[str, int] = {}
    for item in modules:
        counts[item.status] = counts.get(item.status, 0) + 1
    return ModulesRegistryResponse(
        phase=settings.APP_PHASE,
        modules=modules,
        counts_by_status=counts,
    )
