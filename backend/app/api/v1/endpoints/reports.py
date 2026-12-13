"""Risk reports CRUD and Phase 7 deterministic + AI-assisted report generation endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException
from app.core.security import AuthenticatedUser, get_optional_user, verify_bearer_token
from app.schemas.common import ApiResponse
from app.schemas.domain import RiskReportCreate, RiskReportResponse, RiskReportUpdate
from app.services.ai.stock_analysis import generate_ai_stock_analysis
from app.services.domain_service import UserOwnedDomainService
from app.services.intelligence_service import get_stock_calculated_analytics
from app.utils.pagination import (
    PaginatedResponse,
    PaginationParams,
    build_paginated_response,
    get_pagination_params,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


class GenerateReportRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    report_type: str = Field(default="stock_research")
    subject_symbol: str = Field(default="INFY", min_length=1, max_length=32)
    exchange: str = Field(default="NSE", min_length=1, max_length=16)
    analysis_period: str = Field(default="3M", min_length=1, max_length=16)
    include_ai: bool = Field(default=True)


def _service(
    current_user: AuthenticatedUser = Depends(verify_bearer_token),
    settings: Settings = Depends(get_settings),
) -> UserOwnedDomainService:
    return UserOwnedDomainService(settings, current_user, "risk_reports", {"created_at", "title"})


@router.get("", response_model=PaginatedResponse[RiskReportResponse], summary="List risk reports")
def list_reports(
    pagination: PaginationParams = Depends(get_pagination_params),
    svc: UserOwnedDomainService = Depends(_service),
) -> PaginatedResponse[RiskReportResponse]:
    rows, total = svc.list_own(pagination)
    return build_paginated_response(
        [RiskReportResponse(**r) for r in rows], total=total, pagination=pagination
    )


@router.post(
    "",
    response_model=ApiResponse[RiskReportResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create risk report",
)
def create_report(
    payload: RiskReportCreate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[RiskReportResponse]:
    created = svc.create_own(payload.model_dump(mode="json", exclude_none=True))
    return ApiResponse(data=RiskReportResponse(**created), message="Report created")


@router.get("/{report_id}", response_model=ApiResponse[RiskReportResponse], summary="Get risk report")
def get_report(report_id: str, svc: UserOwnedDomainService = Depends(_service)) -> ApiResponse[RiskReportResponse]:
    return ApiResponse(data=RiskReportResponse(**svc.get_own(report_id)))


@router.patch("/{report_id}", response_model=ApiResponse[RiskReportResponse], summary="Update risk report")
def update_report(
    report_id: str,
    payload: RiskReportUpdate,
    svc: UserOwnedDomainService = Depends(_service),
) -> ApiResponse[RiskReportResponse]:
    updated = svc.update_own(report_id, payload.model_dump(exclude_none=True))
    return ApiResponse(data=RiskReportResponse(**updated), message="Report updated")


@router.post(
    "/generate",
    response_model=ApiResponse[Dict[str, Any]],
    summary="Generate a quantitative risk report with optional OpenAI commentary (graceful fallback on AI outage)",
)
def generate_risk_report(
    payload: GenerateReportRequest,
    current_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[Dict[str, Any]]:
    sym = payload.subject_symbol.strip().upper()
    exch = payload.exchange.strip().upper()
    period = payload.analysis_period.strip().upper()
    quant = get_stock_calculated_analytics(
        settings=settings, symbol=sym, exchange=exch, period=period
    )

    ai_generated = False
    ai_status = "disabled"
    ai_analysis: Optional[Dict[str, Any]] = None
    ai_error: Optional[Dict[str, Any]] = None

    if payload.include_ai:
        try:
            ai_res = generate_ai_stock_analysis(
                settings=settings,
                symbol=sym,
                exchange=exch,
                period=period,
                user_id=current_user.id if current_user else None,
            )
            ai_generated = True
            ai_status = "succeeded"
            ai_analysis = ai_res.model_dump()
        except AppException as exc:
            ai_status = "unavailable"
            ai_error = {
                "code": exc.code,
                "message": exc.message,
                "retryable": exc.retryable,
                "status_code": exc.status_code,
            }

    if ai_generated and ai_analysis:
        summary_text = ai_analysis["executive_summary"]["company_overview"]
    elif quant.get("available"):
        perf = quant.get("performance") or {}
        vol = quant.get("volatility") or {}
        dd = quant.get("drawdown") or {}
        summary_text = (
            f"Deterministic quantitative summary for {sym}.{exch} ({period}): "
            f"Total Return {perf.get('total_return_percent')}%, "
            f"Annualized Volatility {vol.get('annualized_volatility_percent')}%, "
            f"Max Drawdown {dd.get('max_drawdown_percent')}%. "
            "AI narrative synthesis unavailable."
        )
    else:
        summary_text = (
            f"Live market data and AI synthesis are currently unavailable for {sym}.{exch} ({period})."
        )

    report_title = payload.title or f"{sym}.{exch} ({period}) Risk Intelligence Report"
    persisted_record: Optional[Dict[str, Any]] = None
    if current_user is not None:
        svc = UserOwnedDomainService(settings, current_user, "risk_reports", {"created_at", "title"})
        try:
            persisted_record = svc.create_own(
                {
                    "title": report_title,
                    "report_type": payload.report_type,
                    "subject_symbol": sym,
                    "analysis_period": period,
                    "executive_summary": summary_text,
                    "status": "generated",
                    "report_payload": {
                        "ai_generated": ai_generated,
                        "ai_status": ai_status,
                        "quant_available": bool(quant.get("available")),
                        "freshness": quant.get("freshness"),
                    },
                }
            )
        except Exception:
            persisted_record = None

    return ApiResponse(
        data={
            "title": report_title,
            "report_type": payload.report_type,
            "subject_symbol": sym,
            "exchange": exch,
            "analysis_period": period,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "ai_generated": ai_generated,
            "ai_status": ai_status,
            "ai_error": ai_error,
            "executive_summary": summary_text,
            "quantitative_metrics": quant,
            "ai_analysis": ai_analysis,
            "persisted_report": persisted_record,
        },
        message="Risk report generated" if ai_generated else "Quantitative report generated (AI synthesis unavailable)",
    )


@router.delete("/{report_id}", response_model=ApiResponse[dict[str, str]], summary="Delete risk report")
def delete_report(
    report_id: str, svc: UserOwnedDomainService = Depends(_service)
) -> ApiResponse[dict[str, str]]:
    svc.delete_own(report_id)
    return ApiResponse(data={"id": report_id}, message="Report deleted")
