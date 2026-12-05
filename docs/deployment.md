# RiskVision AI — Deployment Guide

## 1. Architecture Overview

RiskVision AI deploys cleanly across three managed layers:

1. **Database & Authentication:** Supabase (Managed PostgreSQL + RLS + Supabase Auth JWT).
2. **Backend API & Quantitative Engine:** FastAPI (Python 3.11 + Pandas/NumPy/SciPy + OpenAI SDK) hosted on Render, Railway, or Fly.io.
3. **Frontend Dashboard:** React 19 + Vite + TypeScript static SPA hosted on Vercel (or Cloudflare Pages / Netlify).

> **Security Rule:** Never expose `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, or `OPENAI_API_KEY` in `frontend/.env` or any `VITE_*` variable.

---

## 2. Database Setup (Supabase)

1. Provision a Supabase project (configured project ID: `lcotesaylzjlcfajvnzi`).
2. Apply SQL migrations in order via Supabase SQL Editor or MCP:
   - `backend/migrations/001_core_users_and_market_data.sql`
   - `backend/migrations/002_domain_modules_schema.sql`
   - `backend/migrations/003_rls_policies_and_grants.sql`
   - `backend/migrations/004_harden_functions.sql`
3. Verify RLS is enabled across all 37 `public` tables.

---

## 3. Backend Deployment (Render / Railway / Uvicorn)

1. Root directory: `backend`
2. Build command: `pip install -r requirements.txt`
3. Start command (also defined in `backend/Procfile` and `backend/render.yaml`):
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```
4. Required production environment variables:
   - `APP_ENV=production`
   - `DEBUG=false`
   - `BACKEND_CORS_ORIGINS=["https://your-frontend-domain.vercel.app"]`
   - `SUPABASE_PROJECT_ID=lcotesaylzjlcfajvnzi`
   - `SUPABASE_URL=https://lcotesaylzjlcfajvnzi.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY=<supabase-anon-or-publishable-key>`
   - `SUPABASE_SECRET_KEY=<supabase-service-role-or-secret-key>`
   - `OPENAI_API_KEY=<active-openai-api-key-with-billing-credits>`
   - `OPENAI_MODEL=gpt-4o-mini`
5. Health check endpoint: `GET /health`

---

## 4. Frontend Deployment (Vercel)

1. Root directory: `frontend`
2. Build configuration is declared in `frontend/vercel.json` (includes SPA fallback rewrite to `/index.html`).
3. Environment variables in Vercel Project Settings:
   - `VITE_API_BASE_URL=https://your-backend-domain.onrender.com/api/v1`
   - `VITE_SUPABASE_PROJECT_ID=lcotesaylzjlcfajvnzi`
   - `VITE_SUPABASE_URL=https://lcotesaylzjlcfajvnzi.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`
4. Build command: `npm run build` (`tsc -b && vite build`).
5. Output directory: `dist`.

---

## 5. Post-Deployment Verification Checklist

1. `GET https://<backend>/health` returns `200 OK` with Supabase reachable status.
2. `GET https://<backend>/docs` exposes OpenAPI documentation.
3. Frontend login, registration, and session restore authenticate cleanly via Supabase Auth.
4. `POST /api/v1/ai/stock-analysis` returns structured OpenAI intelligence when `OPENAI_API_KEY` has active billing credits (and cleanly surfaces HTTP 502 error states if quota is exhausted).
5. Confirm `.env` files are excluded from GitHub (`git check-ignore backend/.env frontend/.env`).
