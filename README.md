# RiskVision AI

### See Beyond the Market. Understand Every Risk.

**RiskVision AI** is an AI-powered financial and global risk intelligence platform designed to bring market analytics, portfolio risk measurement, financial research, and global risk monitoring into a unified application.

The platform combines deterministic financial calculations with AI-assisted research to help users understand market movements, evaluate portfolio exposure, identify emerging risks, and analyze the potential impact of financial, economic, political, geopolitical, and climate-related events.

Built with React, TypeScript, FastAPI, Python, Supabase, and Google Gemini, RiskVision AI aims to demonstrate how financial risk analytics and AI-powered intelligence can work together in a modern financial technology application.

---

## Table of Contents

1. [Project Overview](#-project-overview)
2. [Key Features](#-key-features)
3. [Financial Risk Analytics](#-financial-risk-analytics)
4. [Technology Stack](#-technology-stack)
5. [System Architecture](#-system-architecture)
6. [Project Structure](#-project-structure)
7. [AI Integration](#-ai-integration)
8. [Database and Security](#-database-and-security)
9. [API Overview](#-api-overview)
10. [Getting Started](#-getting-started)
11. [Environment Configuration](#-environment-configuration)
12. [Running Locally](#-running-locally)
13. [Testing](#-testing)
14. [Deployment](#-deployment)
15. [Data Integrity and Limitations](#-data-integrity-and-limitations)
16. [Future Enhancements](#-future-enhancements)
17. [Disclaimer](#-disclaimer)

---

## 1. Project Overview

Traditional financial platforms often separate market performance, portfolio analytics, economic indicators, and global risk information.

RiskVision AI aims to connect these areas through a unified financial intelligence platform.

### Core Objectives

- Analyze stock market performance and financial indicators.
- Measure portfolio exposure and quantify potential financial losses.
- Calculate Value at Risk (VaR) and Expected Shortfall (ES).
- Identify market, credit, liquidity, political, geopolitical, and climate-related risks.
- Analyze financial news and significant global events.
- Use AI to summarize financial information and explain potential risk implications.
- Support scenario analysis and portfolio stress testing.
- Present analytical results through interactive dashboards and reports.

### Target Users

- Market Risk Analysts
- Financial Analysts
- Portfolio Managers
- Investment Researchers
- Financial Students and Researchers

### Supported Markets

- Indian Financial Markets
- International Financial Markets

---

## 2. Key Features

### Financial Dashboard
- Market overview and financial indicators.
- Major market indices and volatility indicators.
- Risk monitoring and portfolio summaries.
- Risk scores and analytical visualizations.
- Important market events and alerts.

### Market Overview
- Market index monitoring.
- Market performance analysis.
- Macroeconomic indicators.
- Market news and financial events.

### Stock Analysis
- Stock price visualization.
- Historical performance analysis.
- Financial metrics and indicators.
- Volatility and beta analysis.
- AI-assisted stock intelligence.

### Portfolio Risk Management
- Portfolio creation and management.
- Holdings and allocation analysis.
- Portfolio returns and volatility.
- Correlation analysis.
- Risk contribution analysis.
- Portfolio-level VaR and Expected Shortfall.

### Market Risk
- Historical Value at Risk.
- Parametric Value at Risk.
- Monte Carlo Value at Risk.
- Expected Shortfall.
- Market volatility monitoring.

### Credit Risk
- Probability of Default (PD).
- Loss Given Default (LGD).
- Exposure at Default (EAD).
- Expected Credit Loss (ECL).

### Liquidity Risk
- Amihud illiquidity measurement.
- Trading volume analysis.
- Turnover-based liquidity indicators.

### Global Risk Intelligence

The platform organizes risk analysis across multiple domains:

- Political Risk
- Geopolitical Risk
- Climate Risk
- Company Risk
- Market Risk
- Credit Risk
- Liquidity Risk

### News and Event Intelligence
- Financial news monitoring.
- Global event tracking.
- News classification and impact analysis.
- Source attribution and publication timestamps.
- Verification status for reported information.

### AI Risk Intelligence
- AI-generated financial summaries.
- News impact interpretation.
- Company and sector risk analysis.
- Political and geopolitical risk insights.
- Climate exposure analysis.
- AI-powered financial research chat.

### Scenario Analysis and Stress Testing
- Bullish, Base, and Bearish scenarios.
- Hypothetical market shocks.
- Portfolio sensitivity analysis.
- Stress testing and potential loss assessment.

### Reports and Monitoring
- Risk report generation.
- JSON, Markdown, and CSV exports.
- Watchlists.
- Alerts and notifications.
- AI usage monitoring.

---

## 3. Financial Risk Analytics

A core principle of RiskVision AI is that financial calculations are performed by a deterministic quantitative engine rather than generated by AI.

The backend uses Python, NumPy, Pandas, and SciPy to perform financial calculations.

| Metric | Methodology |
|---|---|
| Simple Returns | Price percentage changes |
| Log Returns | Logarithmic price returns |
| Volatility | Standard deviation of returns |
| Beta | Covariance of asset and market returns divided by market variance |
| Sharpe Ratio | Excess return divided by portfolio volatility |
| Maximum Drawdown | Peak-to-trough portfolio decline |
| Historical VaR | Empirical return-distribution percentile |
| Parametric VaR | Variance-based Gaussian risk estimation |
| Monte Carlo VaR | Simulated return distribution |
| Expected Shortfall | Average loss beyond the VaR threshold |
| Correlation | Correlation matrix of asset returns |
| Risk Contribution | Marginal and component portfolio risk |
| Expected Credit Loss | PD × LGD × EAD |
| Liquidity Risk | Amihud illiquidity and turnover metrics |

### Quantitative Methodology

**Returns**

Simple returns:

`R(t) = (P(t) - P(t-1)) / P(t-1)`

Log returns:

`r(t) = ln(P(t) / P(t-1))`

**Annualized Volatility**

Daily volatility is annualized using the 252-trading-day convention.

**Beta**

`Beta = Cov(Rs, Rm) / Var(Rm)`

**Sharpe Ratio**

`Sharpe Ratio = (Rp - Rf) / σp`

**Expected Credit Loss**

`ECL = PD × LGD × EAD`

**Value at Risk**

The platform supports historical, parametric, and Monte Carlo approaches to estimate potential portfolio losses at a selected confidence level and time horizon.

**Expected Shortfall**

Expected Shortfall measures the average loss in the tail beyond the selected VaR threshold.

All calculations depend on the availability and quality of the underlying financial data and the assumptions of the selected methodology.

---

## 4. Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| Vite | Development and build tooling |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling |
| Radix UI | Accessible UI primitives |
| Lucide React | Icons |
| React Router v7 | Application routing |
| TanStack Query | Server state management |
| React Hook Form | Form management |
| Zod | Schema validation |
| Recharts | Financial visualizations |
| TradingView Lightweight Charts | Market charts |
| Plotly | Interactive charts |
| Supabase JS | Authentication and database integration |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.11 | Backend development |
| FastAPI | REST API framework |
| Pydantic v2 | Data validation |
| Uvicorn | ASGI server |
| Pandas | Financial data processing |
| NumPy | Numerical calculations |
| SciPy | Statistical calculations |
| Supabase Python SDK | Database integration |
| Google GenAI SDK | Gemini AI integration |
| OpenAI SDK | Alternative AI provider |
| Pytest | Backend testing |
| HTTPX | API testing |

### Database and Infrastructure

- Supabase PostgreSQL
- Supabase Authentication
- PostgreSQL Row-Level Security (RLS)
- Git and GitHub
- Vercel – Frontend hosting
- Render – Backend hosting

---

## 5. System Architecture

RiskVision AI follows a frontend-backend architecture with independent financial calculation, data ingestion, AI intelligence, and database layers.

```text
                  USER
                    |
                    v
        REACT + TYPESCRIPT FRONTEND
                    |
          +---------+---------+
          |                   |
          v                   v
    SUPABASE AUTH        FASTAPI BACKEND
          |                   |
          |          +--------+--------+
          |          |        |        |
          |          v        v        v
          |      QUANT     DATA     AI ENGINE
          |      ENGINE   PROVIDERS  (GEMINI/
          |          |        |      OPENAI)
          |          |        |        |
          |          +--------+--------+
          |                   |
          v                   v
             SUPABASE POSTGRESQL
               + RLS POLICIES
```

### Architecture Components

**Frontend Layer**
- Dashboard and application pages.
- Financial charts and visualizations.
- User authentication.
- API communication.
- Portfolio and risk management interfaces.

**Backend Layer**
- REST API endpoints.
- Authentication and authorization.
- Financial calculation services.
- External data integration.
- AI research and analysis services.
- Report generation.

**Quantitative Engine**
- Financial returns and volatility.
- Portfolio risk measurements.
- VaR and Expected Shortfall.
- Credit and liquidity calculations.
- Composite risk scoring.

**AI Intelligence Layer**
- Financial research synthesis.
- News impact interpretation.
- Risk summaries and explanations.
- Structured AI responses.

**Database Layer**
- User profiles.
- Portfolio data.
- Market and financial records.
- Risk analytics.
- AI analyses and conversations.

---

## 6. Project Structure

```text
RiskVision AI/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       └── endpoints/
│   │   ├── calculations/
│   │   ├── core/
│   │   ├── database/
│   │   ├── integrations/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   ├── services/
│   │   │   └── ai/
│   │   ├── utils/
│   │   └── main.py
│   │
│   ├── migrations/
│   ├── tests/
│   ├── .env.example
│   ├── Procfile
│   ├── render.yaml
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── contexts/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── styles/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.ts
│
├── docs/
│   ├── api-documentation.md
│   ├── architecture.md
│   ├── database-design.md
│   └── deployment.md
│
├── .gitignore
└── README.md
```

---

## 7. AI Integration

RiskVision AI uses a provider-independent AI integration architecture.

### Supported Providers

- Google Gemini – Primary configured provider.
- OpenAI – Alternative supported provider.

The active provider and model are configured through backend environment variables.

### AI Capabilities

- Stock analysis and financial research.
- News impact interpretation.
- Political and geopolitical intelligence.
- Climate-related risk interpretation.
- Portfolio and market risk summaries.
- Scenario analysis.
- Conversational financial research.

### AI Safety and Reliability

The AI integration is designed around the following principles:

- AI executes exclusively on the backend.
- API keys are never exposed to the frontend.
- Structured responses are validated using Pydantic schemas.
- External news and event text is treated as untrusted input.
- AI-generated analysis is separated from deterministic financial calculations.
- Source metadata is preserved for evidence-based reporting.
- Provider failures and quota limitations are handled without pretending that AI analysis succeeded.

AI-generated insights are explanatory and do not replace independently calculated financial metrics.

---

## 8. Database and Security

### Database

RiskVision AI uses Supabase PostgreSQL for persistent application data and Supabase Authentication for user identity management.

The database migrations organize data across areas such as:

- User profiles.
- Companies and market data.
- Historical prices and fundamentals.
- Portfolios and holdings.
- Transactions.
- Risk measurements.
- Credit and liquidity exposures.
- News and global events.
- Scenario analysis and stress tests.
- Watchlists and alerts.
- Reports and AI conversations.
- AI analyses and usage logs.

### Security Features

- Supabase Authentication.
- PostgreSQL Row-Level Security.
- User-scoped data access.
- Backend JWT verification.
- API rate limiting.
- Environment-based secret management.
- Input validation.
- Secure CORS configuration.

### Database Migrations

SQL migrations are located in:

`backend/migrations/`

Apply the migrations to the intended Supabase project in the documented order using the Supabase SQL Editor or your approved migration workflow.

Keep RLS enabled and verify the policies before making the application publicly accessible.

---

## 9. API Overview

Backend API base prefix:

`/api/v1`

Interactive API documentation:

`/docs`

### Main API Groups

| API Group | Functionality |
|---|---|
| System | Health checks and application metadata |
| Authentication | Authentication-related endpoints |
| Users | User profile management |
| Market | Market and macroeconomic data |
| Stocks | Stock information and analysis |
| Analytics | Financial and portfolio calculations |
| Portfolios | Portfolio management |
| Risk | Risk analysis modules |
| News | Financial news feeds |
| Events | Global event feeds |
| Scenarios | Scenario analysis |
| Reports | Risk report generation |
| Watchlists | Watchlist management |
| Alerts | Alert management |
| AI | AI-assisted financial intelligence |

### Important Endpoints

```text
GET    /health

GET    /api/v1/meta/enums

POST   /api/v1/analytics/stock
POST   /api/v1/analytics/portfolio
POST   /api/v1/analytics/portfolio/var
POST   /api/v1/analytics/portfolio/expected-shortfall
POST   /api/v1/analytics/credit
POST   /api/v1/analytics/liquidity

GET    /api/v1/news/feed
GET    /api/v1/events/feed
GET    /api/v1/events/country-risk-feed

POST   /api/v1/ai/stock-analysis
POST   /api/v1/ai/news-impact
POST   /api/v1/ai/portfolio
POST   /api/v1/ai/market
POST   /api/v1/ai/chat

POST   /api/v1/reports/generate
```

Refer to the backend OpenAPI documentation for the complete endpoint list, request schemas, and response formats.

---

## 10. Getting Started

### Prerequisites

Install the following before running the project:

- Git
- Node.js 20 or later
- npm
- Python 3.11 or later
- A Supabase account and project
- A Google Gemini API key for the configured AI provider

An OpenAI API key is required only if you choose to use the OpenAI provider.

### Clone the Repository

```bash
git clone https://github.com/Renuka-code-eng/RiskVision-AI.git

cd "RiskVision AI"
```

### Backend Installation

Open a terminal:

```powershell
cd backend

python -m venv .venv
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### Frontend Installation

Open another terminal:

```powershell
cd frontend

npm install
```

---

## 11. Environment Configuration

Create environment files using the provided example files.

### Backend

Create:

`backend/.env`

Configure the required variables:

```env
APP_ENV=development
DEBUG=true

AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.7-flash

SUPABASE_PROJECT_ID=your_supabase_project_id
SUPABASE_URL=your_supabase_project_url

SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key

BACKEND_CORS_ORIGINS=["http://localhost:5173"]
```

The Gemini model shown is an example configuration. Use a model currently available to your API account.

For OpenAI instead:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=your_openai_model
```

Configure any additional market-data, news, climate, and economic provider variables required by your selected integrations. Refer to `backend/.env.example`.

### Frontend

Create:

`frontend/.env`

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1

VITE_SUPABASE_URL=your_supabase_project_url

VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

VITE_SUPABASE_PROJECT_ID=your_supabase_project_id
```

Only public frontend configuration belongs in Vite environment variables.

**Never add Gemini API keys, OpenAI API keys, Supabase secret keys, or service-role keys to the frontend.**

Never commit actual `.env` files to GitHub.

---

## 12. Running Locally

RiskVision AI runs through two separate development servers.

### Terminal 1 – Backend

```powershell
cd backend

.\.venv\Scripts\Activate.ps1

python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

Health endpoint:

`http://127.0.0.1:8000/health`

### Terminal 2 – Frontend

```powershell
cd frontend

npm run dev -- --host 127.0.0.1
```

Frontend:

`http://127.0.0.1:5173`

Keep both terminals running while developing locally.

---

## 13. Testing

### Backend Tests

From the backend directory:

```powershell
.\.venv\Scripts\pytest.exe -v
```

The backend test suite covers areas including:

- API endpoints.
- Financial calculations.
- Authentication and authorization.
- Data providers.
- AI integration.
- Error handling and safety.

### Frontend Type Checking

```powershell
npm run lint
```

### Frontend Production Build

```powershell
npm run build
```

A successful production build confirms that the frontend passes its configured TypeScript and Vite build checks.

---

## 14. Deployment

RiskVision AI uses separate hosting services for the frontend and backend.

| Component | Hosting Platform | Repository Directory |
|---|---|---|
| Frontend | Vercel | `frontend/` |
| Backend | Render | `backend/` |
| Database | Supabase | Managed PostgreSQL |

### Frontend Deployment – Vercel

1. Connect the GitHub repository to Vercel.
2. Select `frontend` as the Root Directory.
3. Choose Vite as the framework preset.
4. Configure the build command:

```bash
npm run build
```

5. Configure the output directory:

```text
dist
```

6. Add the required frontend environment variables.
7. Deploy the project.

### Backend Deployment – Render

1. Connect the GitHub repository to Render.
2. Create a Web Service.
3. Select `backend` as the Root Directory.
4. Set the build command:

```bash
pip install -r requirements.txt
```

5. Set the start command:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

6. Add backend environment variables through Render's Environment settings.
7. Deploy the service.

### Production Configuration

After deployment:

- Set `VITE_API_BASE_URL` to the deployed backend API URL with `/api/v1`.
- Set `FRONTEND_URL` to the deployed Vercel URL.
- Configure `BACKEND_CORS_ORIGINS` with the actual frontend origin.
- Update Supabase Authentication Site URL and Redirect URLs.
- Verify Supabase migrations and RLS policies.
- Test authentication, API connectivity, financial analytics, and AI endpoints.

See [docs/deployment.md](docs/deployment.md) for additional deployment details.

---

## 15. Data Integrity and Limitations

Financial applications must distinguish between actual measurements, estimates, assumptions, and AI-generated interpretations.

RiskVision AI follows these principles:

- Quantitative calculations are independent of AI-generated responses.
- Real data and demonstration data should be clearly distinguished.
- External data freshness and source metadata should be preserved.
- Reported, alleged, confirmed, and unverified information should not be treated as equivalent.
- AI-generated content should not be presented as verified financial fact.
- Missing or unavailable information should not be replaced with invented figures.
- External provider failures should be communicated clearly.

The accuracy of analytics depends on the completeness, quality, and reliability of the underlying data.

---

## 16. Future Enhancements

Potential future development areas include:

- Expanded real-time market data integration.
- More advanced portfolio risk attribution.
- Additional VaR and Expected Shortfall backtesting.
- Historical stress scenario libraries.
- Improved macroeconomic and sovereign risk analytics.
- Sector-level risk intelligence.
- Advanced financial news classification.
- Additional climate risk indicators.
- Enhanced risk monitoring and alert automation.
- Expanded financial reporting and visualization.

These are potential enhancements and should not be interpreted as currently implemented features.

---

## 17. Disclaimer

RiskVision AI is an independent financial technology and educational portfolio project.

It is designed for financial analysis, risk measurement, research, and demonstration purposes.

It does not provide personalized investment advice, guarantee investment returns, or execute trades.

All financial metrics, risk estimates, scenarios, and AI-generated insights should be independently reviewed before being used in real financial decisions.

---

## Author

**Developed by Renuka**

B.Tech – Computer Science and Engineering

GitHub: [Renuka-code-eng](https://github.com/Renuka-code-eng)

**Project:** RiskVision AI

*See Beyond the Market. Understand Every Risk.*