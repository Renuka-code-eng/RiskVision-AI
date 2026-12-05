# RiskVision AI — System Architecture

## 1. Overview

RiskVision AI follows a clean, decoupled **Client–Server Architecture** separating the React + Vite frontend (`frontend/`), the FastAPI REST API (`backend/`), and managed PostgreSQL + Auth on **Supabase** (project `lcotesaylzjlcfajvnzi`).

```text
┌──────────────────────────────────────────────────────────────────────┐
│                        React + Vite Frontend                         │
│  Light-Theme Design System • AppShell • TanStack Query • Charts      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTPS / REST JSON (/api/v1 + Bearer JWT)
┌───────────────────────────────▼──────────────────────────────────────┐
│                           FastAPI Backend                            │
│  Routers (/api/v1/*) ──► Auth / Security (JWT) ──► Services          │
│                                                       │              │
│                        ┌──────────────────────────────┴───────────┐  │
│                        ▼                                          ▼  │
│               BaseRepository                          DataProviderRegistry
│        (User JWT Client / Anon / Admin)           (Market, News, Climate, Econ)
└────────────────────────┬─────────────────────────────────────────────┘
                         │ HTTPS / PostgREST + Auth
┌────────────────────────▼─────────────────────────────────────────────┐
│                    Supabase (lcotesaylzjlcfajvnzi)                   │
│       PostgreSQL 17 (37 Tables + RLS) • Supabase Auth (GoTrue)       │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Frontend Layer (Phase 1 Preserved)

- **Design System (`src/styles/index.css` & `src/components/common/`):** Light-theme institutional palette (`#F7F9FC` canvas, `#FFFFFF` cards/sidebar, `#2563EB` primary accent, `#172033` text, `#E5EAF1` borders), `Inter` typography, `10px–14px` rounded corners, and 22+ reusable UI primitives.
- **Global Layout (`src/layouts/AppShell.tsx`):** Collapsible sidebar, sticky topbar, breadcrumbs, global search, market/currency selectors, notifications, profile menu, and `ErrorBoundary`.
- **Supabase Client (`src/api/supabase.ts`):** Uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` only (no secret keys in client code).

## 3. Backend Layer (Phase 2 Implemented)

1. **Core (`app/core/`):**
   - `config.py`: Pydantic Settings supporting `SUPABASE_URL`, `SUPABASE_ANON_KEY`/`SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_SECRET_KEY`, `DATABASE_URL`, `OPENAI_API_KEY`, `APP_ENV`, and restricted `BACKEND_CORS_ORIGINS`.
   - `security.py`: `verify_bearer_token` validates JWTs directly via Supabase Auth and derives `AuthenticatedUser` from verified claims—never trusting client-sent user IDs.
   - `exceptions.py`: Centralized JSON error envelopes (`400`, `401`, `403`, `404`, `409`, `422`, `500`, `502`).
2. **Database (`app/database/supabase_client.py`):**
   - `get_anon_supabase_client` for public reference reads.
   - `get_user_supabase_client` injecting the verified Bearer JWT into PostgREST so PostgreSQL RLS policies execute on every query.
   - `get_admin_supabase_client` restricted to privileged server-side tasks (e.g., profile backfill on registration).
3. **Data Access & Services (`app/repositories/`, `app/services/`):**
   - `BaseRepository` provides reusable `create`, `get_by_id`, `list` (with filtering, case-insensitive search, sorting, pagination), `update`, `delete`, and `verify_ownership`.
   - Domain services (`auth_service`, `user_service`, `portfolio_service`, `watchlist_service`, `domain_service`) separate business rules from FastAPI routers.
4. **Provider-Independent Integrations (`app/integrations/`):**
   - Abstract contracts (`MarketDataProvider`, `NewsDataProvider`, `ClimateDataProvider`, `EconomicDataProvider`) and `DataProviderRegistry` decouple external APIs (free or paid) from core logic, preserving source attribution and timestamps.
5. **Calculations (`app/calculations/`):** Reserved for Phase 3–4 Pandas/NumPy/SciPy quantitative engines.
