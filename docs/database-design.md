# RiskVision AI — Database Design (Phase 2 Implemented)

- **Database Engine:** Supabase PostgreSQL 17 (`db.lcotesaylzjlcfajvnzi.supabase.co`)
- **Authentication:** Supabase Auth (`auth.users`)
- **Migrations:** Stored in [backend/migrations/](../backend/migrations/) and applied to Supabase project `lcotesaylzjlcfajvnzi`:
  - `001_core_users_and_market_data.sql`
  - `002_domain_modules_schema.sql`
  - `003_rls_policies_and_grants.sql`
  - `004_harden_functions.sql`

## 1. Schema Summary (37 Tables)

| Domain | Tables | Access Policy |
|---|---|---|
| **User & Account** | `profiles`, `user_preferences`, `notification_preferences` | Strictly owner-scoped (`(select auth.uid()) = id / user_id`) |
| **Financial Market Data** | `companies`, `stock_symbols`, `market_indices`, `historical_prices`, `stock_fundamentals`, `economic_indicators` | Public read (`anon, authenticated`); server-side writes |
| **Portfolio** | `portfolios`, `portfolio_holdings`, `portfolio_transactions` | Strictly owner-scoped (with parent `portfolios` check) |
| **Watchlist** | `watchlists`, `watchlist_items` | Strictly owner-scoped (with parent `watchlists` check) |
| **Risk Analytics** | `risk_metrics`, `risk_assessments`, `risk_events`, `risk_scores` | Baseline `user_id IS NULL` readable; private rows owner-scoped |
| **News & Global Events** | `news_articles`, `news_sentiment`, `global_events`, `event_company_mappings`, `event_sector_mappings`, `country_risk_assessments` | Public read (`anon, authenticated`); server-side writes |
| **AI Intelligence** | `ai_conversations`, `ai_messages`, `ai_analyses`, `ai_source_citations`, `ai_usage_logs` | Strictly owner-scoped (except `ai_analyses.is_public = true`) |
| **Scenario & Stress Testing** | `scenarios`, `stress_tests`, `stress_test_results` | Templates readable; user scenarios/tests owner-scoped |
| **Reports & Alerts** | `risk_reports`, `alerts`, `alert_history` | Strictly owner-scoped |
| **Data Management** | `data_sources`, `data_ingestion_logs` | `data_sources` public read; `data_ingestion_logs` server-side only |

## 2. Schema & Security Design Rules Applied

1. **UUID Primary Keys & Foreign Keys:** All tables use `uuid primary key` (`gen_random_uuid()`) and indexed foreign key constraints.
2. **Financial Precision:** Prices, quantities, rates, and risk scores use exact `numeric(p, s)` columns rather than floating-point types.
3. **Timezone-Aware Timestamps:** All timestamps use `timestamptz` with automated `updated_at` triggers (`set search_path = ''`).
4. **Row Level Security (RLS):** Enabled on all 37 `public` tables, using `TO authenticated` / `TO anon`, `(select auth.uid())` caching subqueries, and explicit `USING` + `WITH CHECK` clauses on updates.
5. **Auto-Provisioning Trigger:** `handle_new_user()` inserts `profiles`, `user_preferences`, and `notification_preferences` rows when a user registers in `auth.users`.
