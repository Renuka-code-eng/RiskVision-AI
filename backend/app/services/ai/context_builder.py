"""Retrieves verified stock, quantitative, macro, news, and global event context for AI prompts."""

from typing import Any, Dict, List, Tuple

from app.calculations import compute_expected_shortfall, compute_returns_from_prices, compute_var
from app.core.config import Settings
from app.integrations.openai_client import sanitize_untrusted_text
from app.services.intelligence_service import (
    get_country_risks_feed,
    get_events_feed,
    get_macro_indicators_feed,
    get_news_feed,
    get_stock_calculated_analytics,
)

# Master fundamental & company reference registry (used alongside Phase 4/5 dynamic feeds)
STOCK_FUNDAMENTAL_PROFILES: Dict[str, Dict[str, Any]] = {
    "INFY": {
        "company": "Infosys Limited",
        "sector": "Information Technology",
        "country": "India",
        "currency": "INR",
        "market_cap": "7.86T INR",
        "pe_ratio": 28.4,
        "pb_ratio": 8.6,
        "debt_to_equity": 0.11,
        "roe_percent": 31.2,
        "dividend_yield_percent": 2.14,
        "company_risks": [
            {"title": "US BFSI Discretionary Spend Sensitivity", "severity": "moderate", "status": "disclosed"}
        ],
    },
    "RELIANCE": {
        "company": "Reliance Industries Limited",
        "sector": "Energy & Conglomerates",
        "country": "India",
        "currency": "INR",
        "market_cap": "17.75T INR",
        "pe_ratio": 25.1,
        "pb_ratio": 2.2,
        "debt_to_equity": 0.41,
        "roe_percent": 9.8,
        "dividend_yield_percent": 0.39,
        "company_risks": [
            {"title": "Crude Refining Margin & Maritime Freight Exposure", "severity": "elevated", "status": "disclosed"},
            {"title": "New Energy & Telecom Capex Intensity", "severity": "moderate", "status": "disclosed"},
        ],
    },
    "HDFCBANK": {
        "company": "HDFC Bank Limited",
        "sector": "Banking & Financials",
        "country": "India",
        "currency": "INR",
        "market_cap": "13.28T INR",
        "pe_ratio": 19.6,
        "pb_ratio": 2.8,
        "debt_to_equity": 0.85,
        "roe_percent": 16.4,
        "dividend_yield_percent": 1.12,
        "company_risks": [
            {"title": "Deposit Growth vs Credit-to-Deposit Ratio", "severity": "moderate", "status": "monitored"}
        ],
    },
    "TCS": {
        "company": "Tata Consultancy Services",
        "sector": "Information Technology",
        "country": "India",
        "currency": "INR",
        "market_cap": "15.14T INR",
        "pe_ratio": 31.2,
        "pb_ratio": 14.5,
        "debt_to_equity": 0.08,
        "roe_percent": 48.6,
        "dividend_yield_percent": 1.48,
        "company_risks": [
            {"title": "Visa & Cross-Border Workforce Regulation", "severity": "low", "status": "contained"}
        ],
    },
    "TATAMOTORS": {
        "company": "Tata Motors Limited",
        "sector": "Automobiles",
        "country": "India",
        "currency": "INR",
        "market_cap": "2.99T INR",
        "pe_ratio": 11.4,
        "pb_ratio": 3.1,
        "debt_to_equity": 0.94,
        "roe_percent": 24.1,
        "dividend_yield_percent": 0.72,
        "company_risks": [
            {"title": "EU/China Luxury EV Demand & Tariff Exposure", "severity": "elevated", "status": "disclosed"}
        ],
    },
    "NVDA": {
        "company": "NVIDIA Corporation",
        "sector": "Semiconductors",
        "country": "United States",
        "currency": "USD",
        "market_cap": "3.47T USD",
        "pe_ratio": 52.3,
        "pb_ratio": 44.1,
        "debt_to_equity": 0.16,
        "roe_percent": 91.5,
        "dividend_yield_percent": 0.03,
        "company_risks": [
            {"title": "Export Controls & Hyperscaler Capex Concentration", "severity": "high", "status": "verified_filing"}
        ],
    },
}


def assemble_stock_research_context(
    settings: Settings,
    symbol: str,
    exchange: str = "NSE",
    period: str = "3M",
) -> Tuple[Dict[str, Any], List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Gather all verified quantitative, news, macro, and event context for AI Stock Intelligence."""
    sym = symbol.upper()
    profile = STOCK_FUNDAMENTAL_PROFILES.get(
        sym,
        {
            "company": f"{sym} Corporation",
            "sector": "General Equity",
            "country": "India" if exchange.upper() in {"NSE", "BSE"} else "United States",
            "currency": "INR" if exchange.upper() in {"NSE", "BSE"} else "USD",
            "company_risks": [],
        },
    )

    quant = get_stock_calculated_analytics(
        settings=settings, symbol=sym, exchange=exchange, period=period
    )
    bars = quant.get("bars") or []
    if len(bars) >= 3 and quant.get("available"):
        closes = [b["close"] for b in bars]
        ret_series = compute_returns_from_prices(closes)["returns"]
        var_95 = compute_var(ret_series.tolist(), method="historical", confidence_level=0.95, portfolio_value=100_000.0)
        es_95 = compute_expected_shortfall(
            ret_series.tolist(), method="historical", confidence_level=0.95, portfolio_value=100_000.0
        )
        vol_summary = {
            "annualized_volatility_percent": quant["volatility"]["annualized_volatility_percent"],
            "period_volatility": quant["volatility"]["period_volatility"],
        }
        dd_summary = {
            "max_drawdown_percent": quant["drawdown"]["max_drawdown_percent"],
            "drawdown_start_date": quant["drawdown"]["drawdown_start_date"],
            "trough_date": quant["drawdown"]["trough_date"],
            "recovery_date": quant["drawdown"]["recovery_date"],
            "recovery_duration_periods": quant["drawdown"]["recovery_duration_periods"],
        }
    else:
        var_95 = None
        es_95 = None
        vol_summary = None
        dd_summary = None

    news_all = get_news_feed(settings, limit=20)["items"]
    relevant_news = [
        {
            **n,
            "title": sanitize_untrusted_text(str(n.get("title") or ""), 220),
            "summary": sanitize_untrusted_text(str(n.get("summary") or ""), 500),
        }
        for n in news_all
        if sym in [s.upper() for s in n.get("related_symbols", [])]
        or (n.get("sector") or "").lower() == str(profile["sector"]).lower()
        or n.get("country") == profile["country"]
    ][:5]

    events_all = get_events_feed(settings)["items"]
    relevant_events = [
        {
            **ev,
            "title": sanitize_untrusted_text(str(ev.get("title") or ""), 200),
            "summary": sanitize_untrusted_text(str(ev.get("summary") or ""), 450),
        }
        for ev in events_all
        if sym in [c.upper() for c in ev.get("related_companies", [])]
        or ev.get("country") == profile["country"]
    ][:6]

    macro = get_macro_indicators_feed(settings, country=str(profile["country"]))["items"]
    country_risks = [
        c
        for c in get_country_risks_feed(settings)["items"]
        if c["country_name"].lower() == str(profile["country"]).lower()
    ]

    context = {
        "company_profile": profile,
        "symbol": sym,
        "exchange": exchange.upper(),
        "period": period,
        "price_summary": {
            "latest_price": quant["latest_price"],
            "previous_close": quant["previous_close"],
            "period_start_date": bars[0]["timestamp"] if bars else None,
            "period_end_date": bars[-1]["timestamp"] if bars else None,
            "observations": len(bars),
        },
        "quantitative_metrics": {
            "available": bool(quant.get("available")),
            "status_message": quant.get("status_message"),
            "performance": quant.get("performance"),
            "volatility": vol_summary,
            "drawdown": dd_summary,
            "sharpe": quant.get("sharpe"),
            "var_95_historical": var_95,
            "expected_shortfall_95_historical": es_95,
            "liquidity": quant.get("liquidity"),
            "composite_risk_score": quant.get("risk_score"),
        },
        "macro_indicators": macro,
        "country_risk": country_risks,
        "retrieved_news": relevant_news,
        "retrieved_events": relevant_events,
        "data_freshness": quant["freshness"],
    }
    return context, relevant_news, relevant_events
