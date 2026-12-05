"""End-to-end integration tests against live Supabase Auth, Postgres CRUD, and RLS isolation."""

import uuid

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.supabase_client import (
    get_admin_supabase_client,
    get_user_supabase_client,
)
from app.main import app

client = TestClient(app)


def _create_confirmed_test_user(admin, prefix: str) -> tuple[str, str, str]:
    email = f"{prefix}.{uuid.uuid4().hex[:10]}@riskvision-test.example"
    password = f"RvTest!{uuid.uuid4().hex[:12]}"
    created = admin.auth.admin.create_user(
        {
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"full_name": f"Test {prefix.upper()}"},
        }
    )
    return str(created.user.id), email, password


def test_public_reference_endpoints_return_paginated_envelope() -> None:
    for path in (
        "/api/v1/market/indices",
        "/api/v1/market/indicators",
        "/api/v1/stocks/companies",
        "/api/v1/stocks/symbols",
        "/api/v1/risk/events",
        "/api/v1/news/articles",
        "/api/v1/events/global",
        "/api/v1/events/countries",
    ):
        resp = client.get(f"{path}?page=1&page_size=5")
        assert resp.status_code == 200, f"{path} failed: {resp.text}"
        body = resp.json()
        assert body["success"] is True
        assert isinstance(body["items"], list)
        assert body["meta"]["page"] == 1
        assert body["meta"]["page_size"] == 5


def test_auth_crud_ownership_and_rls_isolation() -> None:
    settings = get_settings()
    admin = get_admin_supabase_client(settings)

    user_a_id = None
    user_b_id = None

    try:
        user_a_id, email_a, pass_a = _create_confirmed_test_user(admin, "usera")
        user_b_id, email_b, pass_b = _create_confirmed_test_user(admin, "userb")

        # 1. Invalid login returns 401
        bad_login = client.post(
            "/api/v1/auth/login",
            json={"email": email_a, "password": "WrongPassword123!"},
        )
        assert bad_login.status_code == 401

        # 2. Valid login for User A and User B
        login_a = client.post("/api/v1/auth/login", json={"email": email_a, "password": pass_a})
        assert login_a.status_code == 200
        token_a = login_a.json()["data"]["access_token"]
        refresh_a = login_a.json()["data"]["refresh_token"]
        assert token_a

        login_b = client.post("/api/v1/auth/login", json={"email": email_b, "password": pass_b})
        assert login_b.status_code == 200
        token_b = login_b.json()["data"]["access_token"]

        headers_a = {"Authorization": f"Bearer {token_a}"}
        headers_b = {"Authorization": f"Bearer {token_b}"}

        # 3. Verify /auth/me and auto-created profile + preferences
        me_resp = client.get("/api/v1/auth/me", headers=headers_a)
        assert me_resp.status_code == 200
        assert me_resp.json()["data"]["id"] == user_a_id

        prof_resp = client.get("/api/v1/users/me/profile", headers=headers_a)
        assert prof_resp.status_code == 200
        assert prof_resp.json()["data"]["email"] == email_a

        upd_prof = client.patch(
            "/api/v1/users/me/profile",
            headers=headers_a,
            json={"organization": "RiskVision QA"},
        )
        assert upd_prof.status_code == 200
        assert upd_prof.json()["data"]["organization"] == "RiskVision QA"

        prefs_resp = client.patch(
            "/api/v1/users/me/preferences",
            headers=headers_a,
            json={"default_market": "IN", "default_currency": "INR"},
        )
        assert prefs_resp.status_code == 200
        assert prefs_resp.json()["data"]["default_market"] == "IN"

        # 4. Portfolio + Holding + Transaction CRUD as User A
        p_create = client.post(
            "/api/v1/portfolios",
            headers=headers_a,
            json={"name": "Core India Equity", "base_currency": "INR"},
        )
        assert p_create.status_code == 201
        portfolio_id = p_create.json()["data"]["id"]
        assert p_create.json()["data"]["user_id"] == user_a_id

        h_create = client.post(
            f"/api/v1/portfolios/{portfolio_id}/holdings",
            headers=headers_a,
            json={
                "symbol": "INFY",
                "exchange": "NSE",
                "asset_name": "Infosys Ltd",
                "quantity": 10,
                "average_buy_price": 1850.5,
                "currency": "INR",
            },
        )
        assert h_create.status_code == 201
        holding_id = h_create.json()["data"]["id"]

        tx_create = client.post(
            f"/api/v1/portfolios/{portfolio_id}/transactions",
            headers=headers_a,
            json={
                "holding_id": holding_id,
                "symbol": "INFY",
                "exchange": "NSE",
                "transaction_type": "buy",
                "quantity": 10,
                "price_per_unit": 1850.5,
                "currency": "INR",
            },
        )
        assert tx_create.status_code == 201

        # 5. Watchlist, Scenario, Report, Alert, and AI Conversation CRUD as User A
        w_create = client.post(
            "/api/v1/watchlists",
            headers=headers_a,
            json={"name": "Tech Leaders"},
        )
        assert w_create.status_code == 201
        watchlist_id = w_create.json()["data"]["id"]

        wi_create = client.post(
            f"/api/v1/watchlists/{watchlist_id}/items",
            headers=headers_a,
            json={"symbol": "TCS", "exchange": "NSE", "risk_threshold": 55},
        )
        assert wi_create.status_code == 201

        sc_create = client.post(
            "/api/v1/scenarios",
            headers=headers_a,
            json={"name": "Rate Hike +100bps", "interest_rate_shock_bps": 100},
        )
        assert sc_create.status_code == 201

        rep_create = client.post(
            "/api/v1/reports",
            headers=headers_a,
            json={"title": "Q4 India Equity Risk", "report_type": "portfolio_risk"},
        )
        assert rep_create.status_code == 201

        al_create = client.post(
            "/api/v1/alerts",
            headers=headers_a,
            json={
                "title": "INFY Volatility Alert",
                "symbol": "INFY",
                "alert_type": "volatility_spike",
                "condition_operator": "gt",
                "threshold_value": 25,
            },
        )
        assert al_create.status_code == 201

        conv_create = client.post(
            "/api/v1/ai/conversations",
            headers=headers_a,
            json={"title": "Infosys Risk Review", "context_type": "stock", "context_symbol": "INFY"},
        )
        assert conv_create.status_code == 201
        conv_id = conv_create.json()["data"]["id"]

        msg_create = client.post(
            f"/api/v1/ai/conversations/{conv_id}/messages",
            headers=headers_a,
            json={"role": "user", "content": "Summarize key risks."},
        )
        assert msg_create.status_code == 201

        # 6. Cross-user RLS & Ownership isolation checks (User B cannot access or mutate User A data)
        b_get_portfolio = client.get(f"/api/v1/portfolios/{portfolio_id}", headers=headers_b)
        assert b_get_portfolio.status_code in (403, 404)

        b_del_portfolio = client.delete(f"/api/v1/portfolios/{portfolio_id}", headers=headers_b)
        assert b_del_portfolio.status_code in (403, 404)

        b_get_watchlist = client.get(f"/api/v1/watchlists/{watchlist_id}", headers=headers_b)
        assert b_get_watchlist.status_code in (403, 404)

        # Direct PostgREST RLS verification under User B JWT
        client_b = get_user_supabase_client(settings, token_b)
        rls_portfolios = client_b.table("portfolios").select("*").eq("id", portfolio_id).execute()
        assert rls_portfolios.data == []

        rls_holdings = client_b.table("portfolio_holdings").select("*").eq("id", holding_id).execute()
        assert rls_holdings.data == []

        rls_update = (
            client_b.table("portfolios")
            .update({"name": "Hijacked"})
            .eq("id", portfolio_id)
            .execute()
        )
        assert rls_update.data == []

        # 7. Session refresh & Logout
        ref_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_a})
        assert ref_resp.status_code == 200
        assert ref_resp.json()["data"]["access_token"]

        logout_resp = client.post("/api/v1/auth/logout", headers=headers_a)
        assert logout_resp.status_code == 200

        # 8. Delete Portfolio as User A (with fresh token)
        fresh_headers_a = {"Authorization": f"Bearer {ref_resp.json()['data']['access_token']}"}
        del_resp = client.delete(f"/api/v1/portfolios/{portfolio_id}", headers=fresh_headers_a)
        assert del_resp.status_code == 200

    finally:
        for uid in (user_a_id, user_b_id):
            if uid:
                try:
                    admin.auth.admin.delete_user(uid)
                except Exception:
                    pass
