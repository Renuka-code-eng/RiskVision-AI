# RiskVision AI

**See Beyond the Market. Understand Every Risk.**

RiskVision AI is an AI-powered financial and global risk intelligence platform built to unify market analytics, company fundamentals, portfolio risk modeling, geopolitical/political/climate risk monitoring, stress testing, and evidence-grounded OpenAI research synthesis inside a clean institutional light-mode interface.

---

## 1. Product Overview

Traditional financial dashboards isolate stock prices from portfolio covariance, tail risk, sovereign macro shifts, climate transition exposure, and primary source news. RiskVision AI connects all of those layers under one platform:

- **Deterministic Quantitative Math First:** All returns, volatilities, betas, Sharpe ratios, drawdowns, historical/parametric/Monte Carlo VaR, Expected Shortfall, liquidity (Amihud illiquidity & volume/turnover ratios), and expected credit loss (`PD * LGD * EAD`) run deterministically in Python using NumPy, Pandas, and SciPy.
- **Evidence-Grounded OpenAI Intelligence:** ChatGPT (`openai` SDK structured outputs) interprets backend-computed analytics and sanitized, source-attributed news/events without ever fabricating prices, probabilities, or URLs.
- **Multi-Tenant Security:** Supabase Auth + PostgreSQL Row-Level Security (`RLS`) isolate user portfolios, holdings, watchlists, alerts, AI conversations, and risk reports.

---

## 2. Main Features

- **Institutional Light-Theme UI (24 Routes):** Dashboard, Market Overview, Stock Analysis (TradingView Lightweight Charts), AI Stock Intelligence, Portfolio Risk (CRUD + Covariance + Allocation), Market Risk (VaR & Expected Shortfall), Credit Risk (PD/LGD/EAD ECL), Liquidity Risk (Amihud & Turnover), Political Risk, Climate Risk (Physical vs Transition), Geopolitical Risk, Company Risk, Global News & Events, AI Risk Intelligence, Scenario Analysis, Stress Testing, Risk Reports (JSON/Markdown/CSV export), Watchlists, Alerts, Settings, Login, Register, Reset Password.
- **Quantitative Analytics API (`/api/v1/analytics/*`):** Returns, volatility (`252` trading days convention), beta, Sharpe, drawdown, VaR, Expected Shortfall, correlation matrix, component risk contribution, liquidity, credit risk, and weighted composite risk scoring.
- **Provider-Independent Data Ingestion (`/api/v1/news/*`, `/api/v1/events/*`, `/api/v1/market/*`):** Normalized external records preserving original publisher metadata, publication timestamps, retrieval timestamps, verification status (`confirmed` vs `alleged`/`unverified`), deduplication, and staleness/freshness reporting.
- **OpenAI Stock & Multi-Domain Intelligence (`/api/v1/ai/*`):** Executive summary, historical performance attribution, separated news sentiment vs financial impact, political/geopolitical/climate exposure, Bullish/Base/Bearish scenarios, historical vs hypothetical potential losses, user-scoped RAG research chat, rate limiting, token usage logging, and 10-minute response caching.

---

## 3. Technology Stack

### Frontend
- **Framework & Build:** React 19, Vite 6, TypeScript 5.8
- **Styling & UI:** Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-slot`, `@radix-ui/react-tooltip`), Lucide React
- **State, Routing & Forms:** React Router v7, TanStack Query v5, React Hook Form, Zod
- **Charts & Visualization:** Recharts, TradingView Lightweight Charts, Plotly (`plotly.js-dist-min`)
- **Auth Client:** `@supabase/supabase-js`

### Backend
- **Framework:** Python 3.11, FastAPI, Pydantic v2, Uvicorn
- **Quantitative Analytics:** Pandas, NumPy, SciPy
- **Database & Auth:** Supabase PostgreSQL (`supabase-py`, Supabase Auth JWT + RLS)
- **AI Engine:** OpenAI ChatGPT API (`openai>=1.60.0`, default `gpt-4o-mini` via `OPENAI_MODEL`)
- **Testing & HTTP:** Pytest, HTTPX

---

## 4. Architecture

```text
React + TypeScript (Vite SPA, Light Theme Only)
  │
  ├── Direct Supabase Auth Session (JWT login, signup, password reset)
  │
  └── FastAPI Backend (/api/v1/*)
        ├── Security & Middleware (CORS, JWT verification, sliding-window rate limits)
        ├── Quantitative Engine (backend/app/calculations/* — NumPy/Pandas/SciPy)
        ├── Data Providers & Normalizers (Yahoo Finance, RSS/News, Macro, Events)
        ├── OpenAI Client & AI Services (backend/app/services/ai/* — Pydantic Structured Outputs)
        └── Supabase PostgreSQL Repositories (RLS-enforced user client + server admin client)
```

---

## 5. Folder Structure

```text
RiskVision AI/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/     # 16 FastAPI endpoint modules (auth, portfolios, analytics, ai, risk, etc.)
│   │   ├── calculations/         # 14 pure Python/NumPy/Pandas/SciPy financial calculation modules
│   │   ├── core/                 # config.py, security.py, exceptions.py, logging_config.py
│   │   ├── database/             # supabase_client.py
│   │   ├── integrations/         # openai_client.py, Yahoo/RSS/News/Macro/Events providers
│   │   ├── models/               # Internal model definitions
│   │   ├── repositories/         # BaseRepository CRUD & pagination
│   │   ├── schemas/              # Pydantic request/response contracts
│   │   ├── services/             # Domain services + services/ai/* OpenAI pipelines
│   │   ├── utils/                # Pagination & shared helpers
│   │   └── main.py               # FastAPI entrypoint
│   ├── migrations/               # 001..004 SQL schema & RLS policy files
│   ├── tests/                    # Pytest suites (API, Auth, Quant Math, Providers, AI Safety)
│   ├── .env.example
│   ├── Procfile
│   ├── render.yaml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                  # Fetch client + Supabase token attachment
│   │   ├── components/           # ai/, charts/, common/, layout/
│   │   ├── constants/            # Navigation, theme tokens
│   │   ├── contexts/             # AppContext, AuthContext
│   │   ├── data/                 # Structured sample market fixtures
│   │   ├── hooks/                # TanStack Query API & AI hooks
│   │   ├── layouts/              # AppShell, AuthLayout
│   │   ├── pages/                # 24 route pages
│   │   ├── routes/               # React Router configuration
│   │   ├── styles/               # Light-theme CSS tokens
│   │   ├── types/                # TypeScript domain contracts
│   │   └── utils/                # Formatters & helpers
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.ts
├── docs/
│   ├── api-documentation.md
│   ├── architecture.md
│   ├── database-design.md
│   └── deployment.md
├── .gitignore
└── README.md
```

---

## 6. Database Overview

- **Platform:** Supabase PostgreSQL (Project ID: `lcotesaylzjlcfajvnzi`)
- **Schema Scope:** 37 normalized tables defined across `001_core_users_and_market_data.sql` and `002_domain_modules_schema.sql`, covering user profiles, companies, historical prices, fundamentals, portfolios, holdings, transactions, risk scores, VaR/ES metrics, credit/liquidity exposures, global events, news articles, source citations, scenarios, stress tests, watchlists, alerts, risk reports, AI conversations, AI messages, AI analyses, and AI usage logs.
- **Security:** `003_rls_policies_and_grants.sql` enables Row-Level Security (`RLS`) across all 37 tables so user-owned tables enforce `auth.uid() = user_id` while shared market reference feeds permit authenticated/read-only access. `004_harden_functions.sql` restricts `handle_new_user()` execution privileges.

---

## 7. API Overview

Base prefix: `/api/v1` (Interactive OpenAPI docs available at `/docs`).

- **System & Meta:** `GET /health`, `GET /api/v1/meta/enums`
- **Auth & Users:** `/api/v1/auth/*`, `/api/v1/users/me`
- **Markets & Equities:** `/api/v1/market/macro-feed`, `/api/v1/stocks/*`
- **Analytics Engine:** `POST /api/v1/analytics/stock`, `/api/v1/analytics/portfolio`, `/api/v1/analytics/portfolio/var`, `/api/v1/analytics/portfolio/expected-shortfall`, `/api/v1/analytics/credit`, `/api/v1/analytics/liquidity`
- **Portfolios & Risk Modules:** `/api/v1/portfolios/*`, `/api/v1/risk/*`, `/api/v1/scenarios/*`, `/api/v1/reports/*`
- **Global Feeds:** `/api/v1/news/feed`, `/api/v1/events/feed`, `/api/v1/events/country-risk-feed`
- **Watchlists & Alerts:** `/api/v1/watchlists/*`, `/api/v1/alerts/*`
- **OpenAI Intelligence:** `POST /api/v1/ai/stock-analysis`, `/news-impact`, `/political`, `/geopolitical`, `/climate`, `/portfolio`, `/market`, `/scenario`, `/chat`, `GET /usage`, and `/conversations/*`

---

## 8. AI Integration

- **Server-Only Execution:** `OpenAIServiceClient` runs exclusively in `backend/app/integrations/openai_client.py`; keys are never sent to React.
- **Structured Outputs:** Uses `client.chat.completions.parse(..., response_format=PydanticModel)` with strict schema validation (`StockIntelligenceResponse`, `DomainInsightResponse`, `ResearchChatResponse`).
- **Prompt Injection Defense:** External news/event text passes through `sanitize_untrusted_text(...)` before prompt assembly.
- **No Fabricated Citations:** `build_trusted_citations(...)` attaches metadata strictly from backend-retrieved analytics, news, and global event records.
- **Safety & Quotas:** `15 req/min` sliding-window rate limiter, `150,000` daily token quota per user, `35s` request timeout, exponential backoff retries, 10-minute response cache, and safe HTTP `502` failures (never faking AI success).

---

## 9. Financial Calculation Methodology

Implemented cleanly in `backend/app/calculations/`:
- **Returns (`returns.py`):** Simple `R(t) = (P(t) - P(t-1)) / P(t-1)` and Log `r(t) = ln(P(t) / P(t-1))`, with missing/duplicate timestamp handling and split/dividend adjustments where supplied.
- **Volatility & Ratios (`volatility.py`, `beta.py`, `sharpe.py`, `drawdown.py`):** Annualized volatility with explicit `252` trading periods convention, rolling windows, Beta `Cov(Rs, Rm) / Var(Rm)`, Sharpe `(Rp - Rf) / sigma_p`, and peak-to-trough Drawdown with recovery duration.
- **Tail Risk (`var.py`, `expected_shortfall.py`):** Historical empirical percentile, Parametric Gaussian VaR, seeded Monte Carlo VaR, and Expected Shortfall (`CVaR`, mean tail loss beyond VaR cutoff).
- **Portfolio, Liquidity & Credit (`portfolio.py`, `correlation.py`, `liquidity.py`, `credit.py`, `risk_scoring.py`):** Covariance matrix portfolio volatility, Marginal & Component Risk Contribution (`CRC`), Amihud illiquidity ratio, `ECL = PD * LGD * EAD`, and weighted 0–100 composite risk classification.

---

## 10. Installation

### Prerequisites
- Node.js 20+ and npm
- Python 3.11+
- Supabase account/project and OpenAI API key

### Clone & Setup
```powershell
# Backend virtual environment
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Frontend packages
cd ..\frontend
npm install
```

---

## 11. Local Development

```powershell
# Terminal 1 — FastAPI Backend (port 8000)
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000

# Terminal 2 — Vite React Frontend (port 5173, proxies /api -> 127.0.0.1:8000)
cd frontend
npm run dev
```

---

## 12. Environment Variables

Copy `.env.example` into `.env` inside both `backend/` and `frontend/`. Never commit `.env`.

### Backend (`backend/.env.example`)
- `APP_ENV`, `DEBUG`, `BACKEND_CORS_ORIGINS`
- `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`
- `OPENAI_API_KEY`, `OPENAI_MODEL`
- `MARKET_DATA_PROVIDER`, `MARKET_DATA_API_KEY`, `NEWS_DATA_PROVIDER`, `NEWS_API_KEY`, `CLIMATE_DATA_PROVIDER`, `CLIMATE_DATA_API_KEY`, `ECONOMIC_DATA_PROVIDER`, `ECONOMIC_DATA_API_KEY`

### Frontend (`frontend/.env.example`)
- `VITE_API_BASE_URL`
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

---

## 13. Testing

```powershell
# Backend full unit, API, quant calculation, provider, and AI safety tests
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend TypeScript check & production build verification
cd frontend
npm run lint
npm run build
```

---

## 14. Deployment

See [docs/deployment.md](docs/deployment.md) for full Supabase migration, FastAPI (`render.yaml` / `Procfile`), and Vercel (`vercel.json`) instructions.

---

## 15. Limitations and Disclaimers

- **Informational Use Only:** RiskVision AI is an analytical and educational financial intelligence platform. It does **not** provide investment advice, buy/sell execution signals, or guaranteed return forecasts.
- **External API Dependencies:** Live OpenAI synthesis requires active billing credits on the configured `OPENAI_API_KEY`; live external market/news feeds fall back safely to documented sample/mock adapters when live provider keys or outbound network access are unavailable.
- **Quantitative Assumptions:** Parametric VaR assumes near-normal return behavior over short horizons, and scenario stress shocks evaluate deterministic shock mappings rather than calibrated equilibrium forecasts.
