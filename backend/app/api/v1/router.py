"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    ai,
    alerts,
    analytics,
    auth,
    events,
    health,
    market,
    meta,
    news,
    portfolios,
    reports,
    risk,
    scenarios,
    stocks,
    users,
    watchlists,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(meta.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(market.router)
api_router.include_router(stocks.router)
api_router.include_router(portfolios.router)
api_router.include_router(risk.router)
api_router.include_router(analytics.router)
api_router.include_router(news.router)
api_router.include_router(events.router)
api_router.include_router(ai.router)
api_router.include_router(scenarios.router)
api_router.include_router(reports.router)
api_router.include_router(watchlists.router)
api_router.include_router(alerts.router)
