# RiskVision AI — API Documentation (Phase 2)

- **Local Base URL:** `http://localhost:8000`
- **API Prefix:** `/api/v1`
- **Interactive Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Authentication:** `Authorization: Bearer <supabase_access_token>` (validated via Supabase Auth on protected endpoints).

## 1. System & Health Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Service identity, version, phase, and docs URL |
| `GET` | `/health` | Public | Root health & Supabase connectivity check |
| `GET` | `/api/v1/health` | Public | Versioned health & subsystem status |
| `GET` | `/api/v1/meta/modules` | Public | Platform module registry |
| `GET` | `/api/v1/meta/providers` | Public | External data provider readiness (no secrets exposed) |

## 2. Authentication & Users

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register user via Supabase Auth & provision profile/preferences |
| `POST` | `/api/v1/auth/login` | Public | Sign in and obtain Bearer access & refresh tokens |
| `POST` | `/api/v1/auth/refresh` | Public | Refresh expired access token |
| `POST` | `/api/v1/auth/logout` | Bearer | Revoke current session |
| `POST` | `/api/v1/auth/password-reset` | Public | Trigger password reset email |
| `GET` | `/api/v1/auth/me` | Bearer | Verify token and return authenticated identity |
| `GET` / `PATCH` | `/api/v1/users/me/profile` | Bearer | Read/update own profile |
| `GET` / `PATCH` | `/api/v1/users/me/preferences` | Bearer | Read/update own market/currency/UI preferences |
| `GET` / `PATCH` | `/api/v1/users/me/notifications` | Bearer | Read/update own alert channel toggles |

## 3. Versioned Domain Endpoints (`/api/v1`)

All list endpoints support `page`, `page_size` (1–100), `sort_by`, and `sort_order` (`asc`/`desc`), returning a consistent `PaginatedResponse` (`items`, `meta`).

- **Market (`/api/v1/market`):** `GET /indices`, `GET /indicators`
- **Stocks (`/api/v1/stocks`):** `GET /companies`, `GET /companies/{company_id}`, `GET /symbols`
- **Portfolios (`/api/v1/portfolios`, Bearer):** Full CRUD for portfolios (`/`), holdings (`/{id}/holdings`), and transactions (`/{id}/transactions`)
- **Watchlists (`/api/v1/watchlists`, Bearer):** Full CRUD for watchlists (`/`) and items (`/{id}/items`)
- **Risk (`/api/v1/risk`):** `GET /events` (public), `GET/POST/DELETE /assessments` (Bearer)
- **News (`/api/v1/news`):** `GET /articles`, `GET /articles/{article_id}`
- **Global Events (`/api/v1/events`):** `GET /global`, `GET /countries`
- **AI (`/api/v1/ai`, Bearer):** CRUD for `/conversations` and `/{id}/messages` (OpenAI inference connects in Phase 6)
- **Scenarios (`/api/v1/scenarios`, Bearer):** Full CRUD for `/scenarios`
- **Reports (`/api/v1/reports`, Bearer):** Full CRUD for `/reports`
- **Alerts (`/api/v1/alerts`, Bearer):** Full CRUD for `/alerts`

## 4. Standard Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "unauthorized",
    "message": "Missing Authorization Bearer token",
    "details": null
  }
}
```
