"""Structured Pydantic schemas and post-generation citation/safety validation."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
import uuid

from pydantic import BaseModel, Field


class TrustedSourceCitation(BaseModel):
    publisher: str
    title: str
    published_at: str
    source_url: Optional[str] = None
    retrieved_at: str
    source_type: str = "retrieved_record"


class ExecutiveSummarySection(BaseModel):
    company_overview: str
    historical_performance_summary: str
    current_financial_position: str
    volatility_assessment: str
    financial_health_assessment: str
    positive_factors: List[str]
    negative_factors: List[str]
    main_risks: List[str]
    uncertainties: List[str]


class HistoricalPerformanceSection(BaseModel):
    narrative: str
    major_movements: List[str]
    strong_and_weak_periods: str
    volatility_changes: str
    drawdown_and_recovery: str
    benchmark_comparison: str


class FinancialHealthSection(BaseModel):
    revenue_and_earnings: str
    profitability: str
    debt_and_leverage: str
    cashflow_and_liquidity: str
    valuation: str
    overall_stability: str


class NewsImpactItem(BaseModel):
    headline: str
    sentiment: Literal["positive", "negative", "neutral", "mixed"]
    potential_impact: Literal[
        "potentially_positive", "potentially_negative", "limited", "uncertain"
    ]
    what_happened: str
    why_it_matters: str
    affected_operations: str
    affected_financial_metrics: str
    short_term_impact: str
    long_term_impact: str
    supporting_evidence: str
    contradictory_evidence: str
    confidence_and_uncertainty: str


class ExternalRiskSection(BaseModel):
    summary: str
    key_drivers: List[str]
    company_exposure: str
    financial_implications: str
    evidence_status: str
    uncertainty: str


class ClimateRiskSection(ExternalRiskSection):
    physical_risks: str
    transition_risks: str


class PotentialLossSection(BaseModel):
    observed_historical_losses: str
    hypothetical_tail_estimates: str
    major_downside_risks: List[str]
    distinction_note: str


class ScenarioBlock(BaseModel):
    assumptions: List[str]
    supporting_factors: List[str]
    negative_factors: List[str]
    potential_catalysts: List[str]
    main_risks: List[str]
    short_term_outlook: str
    medium_term_outlook: str
    long_term_outlook: str


class StockIntelligenceModel(BaseModel):
    """Schema passed directly to OpenAI Structured Outputs."""

    executive_summary: ExecutiveSummarySection
    historical_performance: HistoricalPerformanceSection
    financial_health: FinancialHealthSection
    news_analysis: List[NewsImpactItem]
    political_risk: ExternalRiskSection
    geopolitical_risk: ExternalRiskSection
    climate_risk: ClimateRiskSection
    potential_losses: PotentialLossSection
    bullish_scenario: ScenarioBlock
    base_scenario: ScenarioBlock
    bearish_scenario: ScenarioBlock
    key_watchpoints: List[str]
    confidence_level: Literal["high", "moderate", "low"]
    limitations: List[str]


class StockIntelligenceResponse(BaseModel):
    """Complete validated API response for AI Stock Intelligence (Phase 6 Section 15)."""

    analysis_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company: str
    symbol: str
    exchange: str
    analysis_timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    prompt_version: str
    model_name: str
    cached: bool = False
    data_coverage: float
    executive_summary: ExecutiveSummarySection
    historical_performance: HistoricalPerformanceSection
    financial_health: FinancialHealthSection
    news_analysis: List[NewsImpactItem]
    political_risk: ExternalRiskSection
    geopolitical_risk: ExternalRiskSection
    climate_risk: ClimateRiskSection
    potential_losses: PotentialLossSection
    bullish_scenario: ScenarioBlock
    base_scenario: ScenarioBlock
    bearish_scenario: ScenarioBlock
    key_watchpoints: List[str]
    source_citations: List[TrustedSourceCitation]
    confidence_level: Literal["high", "moderate", "low"]
    limitations: List[str]
    disclaimer: str = (
        "Informational research analysis only. Does not constitute investment advice, "
        "buy/sell recommendations, or guaranteed return predictions."
    )
    usage: Dict[str, Any] = Field(default_factory=dict)


class DomainInsightModel(BaseModel):
    """Structured OpenAI output for news impact, domain risk, portfolio, market, or scenarios."""

    executive_summary: str
    factual_observations: List[str]
    analytical_interpretation: str
    financial_implications: str
    supporting_evidence: List[str]
    contradictory_or_missing_evidence: List[str]
    key_watchpoints: List[str]
    confidence_level: Literal["high", "moderate", "low"]
    uncertainty_disclosure: str


class DomainInsightResponse(BaseModel):
    analysis_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    domain: str
    subject: str
    analysis_timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    prompt_version: str
    model_name: str
    cached: bool = False
    insight: DomainInsightModel
    source_citations: List[TrustedSourceCitation]
    disclaimer: str = (
        "AI-generated analytical commentary separated from factual inputs. Not financial advice."
    )
    usage: Dict[str, Any] = Field(default_factory=dict)


class ResearchChatModel(BaseModel):
    """Structured OpenAI output for interactive research chat."""

    factual_grounding: str
    analysis_response: str
    uncertainty_note: str
    follow_up_questions: List[str]


class ResearchChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    model_name: str
    factual_grounding: str
    analysis_response: str
    uncertainty_note: str
    follow_up_questions: List[str]
    source_citations: List[TrustedSourceCitation]
    disclaimer: str = "Informational research assistant only; verify figures against primary sources."
    usage: Dict[str, Any] = Field(default_factory=dict)


def build_trusted_citations(
    news_items: List[Dict[str, Any]],
    events_items: List[Dict[str, Any]],
    symbol: str,
) -> List[TrustedSourceCitation]:
    """Attach ONLY verified source citations directly from backend-retrieved records."""
    citations: List[TrustedSourceCitation] = [
        TrustedSourceCitation(
            publisher="RiskVision Quantitative Engine",
            title=f"{symbol} Price, Volatility, Drawdown & Liquidity Analytics",
            published_at=datetime.now(timezone.utc).date().isoformat(),
            source_url=None,
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            source_type="calculation",
        )
    ]

    for n in news_items:
        citations.append(
            TrustedSourceCitation(
                publisher=str(n.get("publisher") or "News Provider"),
                title=str(n.get("title") or "News Article"),
                published_at=str(n.get("published_at") or ""),
                source_url=n.get("source_url"),
                retrieved_at=str(n.get("retrieved_at") or datetime.now(timezone.utc).isoformat()),
                source_type="news",
            )
        )

    for ev in events_items:
        citations.append(
            TrustedSourceCitation(
                publisher=str(ev.get("source_name") or "Event Feed"),
                title=str(ev.get("title") or "Global Event"),
                published_at=str(ev.get("event_timestamp") or ""),
                source_url=ev.get("source_url"),
                retrieved_at=str(ev.get("retrieved_at") or datetime.now(timezone.utc).isoformat()),
                source_type="global_event",
            )
        )

    return citations
