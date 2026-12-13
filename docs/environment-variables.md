# RiskVision AI — Environment Variables Reference

Never commit `.env`, `.env.local`, or production secret keys to GitHub. Copy the `.env.example` templates locally or set these in Vercel / Render dashboards.

---

## Frontend (`frontend/.env.example`) — Deployed on Vercel

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | FastAPI base URL (`http://localhost:8000/api/v1` locally, `https://<render-service>.onrender.com/api/v1` in production) |
| `VITE_SUPABASE_URL` | Yes | Supabase Project URL (`https://<project-id>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase public publishable key (`sb_publishable_...`) |
| `VITE_SUPABASE_ANON_KEY` | Optional | Legacy alias if project uses anon JWT instead of publishable key |
| `VITE_SUPABASE_PROJECT_ID` | Optional | Supabase project reference ID |

> **Security Rule:** Never place `GEMINI_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, or market/news API keys in any `VITE_*` variable.

---

## Backend (`backend/.env.example`) — Deployed on Render

| Variable | Required | Purpose |
|---|---|---|
| `APP_ENV` | Yes | `development` or `production` |
| `PORT` | Render sets auto | Server bind port (`8000` default) |
| `ENABLE_MOCK_DATA` | Yes | Must be `false` in production so missing provider data never fakes market numbers |
| `FRONTEND_URL` | Yes | Deployed Vercel origin (e.g. `https://riskvision-ai.vercel.app`) automatically added to CORS |
| `BACKEND_CORS_ORIGINS` | Yes | JSON array of allowed origins |
| `SUPABASE_URL` | Yes | Supabase Project URL |
| `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY` | Yes | User-scoped RLS Supabase client key |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Yes | Privileged server-only Supabase key (never sent to frontend) |
| `AI_PROVIDER` | Yes | Active AI backend provider: `gemini` (default) or `openai` |
| `GEMINI_API_KEY` | For AI features | Google Gemini API secret key (used by backend `google-genai` only) |
| `GEMINI_MODEL` | Optional | Gemini model identifier (`gemini-3.8-flash` default) |
| `OPENAI_API_KEY` | Optional | OpenAI secret key (only needed when `AI_PROVIDER=openai`) |
| `OPENAI_MODEL` | Optional | OpenAI model identifier (`gpt-4o-mini` default) |
| `MARKET_DATA_PROVIDER` | Optional | `yahoo` (default), `twelve_data`, `alpha_vantage`, or `financial_modeling_prep` |
| `TWELVE_DATA_API_KEY` / `ALPHA_VANTAGE_API_KEY` / `FMP_API_KEY` | Optional | Dedicated commercial/freemium market provider keys |
| `NEWS_DATA_PROVIDER` | Optional | `rss` (default) or `newsapi` |
| `NEWS_API_KEY` | Optional | NewsAPI key if `NEWS_DATA_PROVIDER=newsapi` |
