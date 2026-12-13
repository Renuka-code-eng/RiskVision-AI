# RiskVision AI — External Data Providers Architecture

All market, macroeconomic, news, climate, and geopolitical providers execute strictly server-side behind `backend/app/services/`.

---

## 1. Market Data Providers (`backend/app/services/market_data/`)

| Provider | Adapter File | Coverage | Auth Required | Notes |
|---|---|---|---|---|
| **Yahoo Finance v8 Chart** | `yahoo_finance.py` | NSE (`.NS`, `^NSEI`, `^NSEBANK`), BSE (`.BO`, `^BSESN`), US (`^GSPC`, `^IXIC`, `^VIX`, equities), FX (`INR=X`) | No API key | Delayed / exchange-session OHLCV (`1D` intraday up to `ALL` monthly); rate-limited under heavy automated volume; cached `60s`–`300s`. |
| **Twelve Data** | `twelve_data.py` | Global & NSE/BSE equities | `TWELVE_DATA_API_KEY` | Optional primary/fallback adapter via `MARKET_DATA_PROVIDER=twelve_data`. |
| **Alpha Vantage** | `alpha_vantage.py` | US & selected global equities | `ALPHA_VANTAGE_API_KEY` | Free tier capped at 25 req/day; does not include full NSE/BSE index quotes. |
| **Financial Modeling Prep** | `financial_modeling_prep.py` | US & global equities | `FMP_API_KEY` | Optional adapter for historical daily OHLCV & quotes. |

### Strict No-Fake-Data Contract
- `validate_ohlcv_bars()` drops negative/zero/duplicate timestamps without inventing replacements.
- When `ENABLE_MOCK_DATA=false` and upstream providers fail, endpoints return `available: false` and `"Live market data unavailable"` rather than synthetic curves.

---

## 2. News, Macroeconomic & Hazard Providers

- **News (`backend/app/services/news/news_service.py`):** Uses **BBC Business & World RSS Feeds** by default (or **NewsAPI** when `NEWS_API_KEY` is configured), normalizing timestamps, publisher URLs, country/ticker tags, and preserving `unverified` vs `verified` quality flags. Completely independent of OpenAI.
- **Climate & Hazards (`backend/app/services/climate/climate_service.py`):** Queries **NASA EONET v3** (wildfires, severe storms, cyclones, floods, volcanoes) and **USGS Earthquake Hazards GeoJSON** (`4.5_week`), providing real latitude/longitude coordinates and separating active hazard alerts from long-term transition policy items.
- **Political & Geopolitical Events (`backend/app/services/geopolitical/geopolitical_service.py`):** Extracts verified geo-tagged political/geopolitical news items and maps only mentioned countries/regions without generating synthetic risk events.
- **Macroeconomic Data (`backend/app/services/risk/risk_service.py`):** Queries **World Bank Open Data API v2** (`FP.CPI.TOTL.ZG`, `NY.GDP.MKTP.KD.ZG`) with `1h` caching.
