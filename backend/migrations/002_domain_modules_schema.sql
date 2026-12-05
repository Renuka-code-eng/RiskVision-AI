-- RiskVision AI — Phase 2 Migration 002
-- Portfolios, Watchlists, Risk Analytics, News & Global Events, AI, Scenarios, Stress Testing, Reports & Alerts

-- ============================================================================
-- 4. PORTFOLIO TABLES
-- ============================================================================

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  base_currency text not null default 'INR' check (char_length(base_currency) = 3),
  benchmark_symbol text default 'NIFTY50',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists portfolios_user_id_idx on public.portfolios (user_id);

create trigger set_portfolios_updated_at
  before update on public.portfolios
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  stock_symbol_id uuid references public.stock_symbols (id) on delete set null,
  symbol text not null,
  exchange text not null default 'NSE',
  asset_name text not null,
  sector text,
  quantity numeric(18, 6) not null check (quantity >= 0),
  average_buy_price numeric(18, 6) not null check (average_buy_price >= 0),
  currency text not null default 'INR' check (char_length(currency) = 3),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (portfolio_id, symbol, exchange)
);

create index if not exists portfolio_holdings_portfolio_id_idx on public.portfolio_holdings (portfolio_id);
create index if not exists portfolio_holdings_stock_symbol_id_idx on public.portfolio_holdings (stock_symbol_id);

create trigger set_portfolio_holdings_updated_at
  before update on public.portfolio_holdings
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_transactions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  holding_id uuid references public.portfolio_holdings (id) on delete set null,
  symbol text not null,
  exchange text not null default 'NSE',
  transaction_type text not null check (transaction_type in ('buy', 'sell', 'dividend', 'split', 'fee', 'deposit', 'withdrawal')),
  quantity numeric(18, 6) not null check (quantity >= 0),
  price_per_unit numeric(18, 6) not null check (price_per_unit >= 0),
  fees numeric(14, 4) not null default 0 check (fees >= 0),
  currency text not null default 'INR' check (char_length(currency) = 3),
  executed_at timestamptz not null default timezone('utc', now()),
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists portfolio_transactions_portfolio_id_idx on public.portfolio_transactions (portfolio_id, executed_at desc);
create index if not exists portfolio_transactions_holding_id_idx on public.portfolio_transactions (holding_id);

-- ============================================================================
-- 5. WATCHLIST TABLES
-- ============================================================================

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists watchlists_user_id_idx on public.watchlists (user_id);

create trigger set_watchlists_updated_at
  before update on public.watchlists
  for each row execute function public.set_updated_at();

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists (id) on delete cascade,
  stock_symbol_id uuid references public.stock_symbols (id) on delete set null,
  symbol text not null,
  exchange text not null default 'NSE',
  target_price numeric(18, 6),
  risk_threshold numeric(6, 2) check (risk_threshold is null or (risk_threshold >= 0 and risk_threshold <= 100)),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (watchlist_id, symbol, exchange)
);

create index if not exists watchlist_items_watchlist_id_idx on public.watchlist_items (watchlist_id);
create index if not exists watchlist_items_stock_symbol_id_idx on public.watchlist_items (stock_symbol_id);

-- ============================================================================
-- 6. RISK ANALYTICS TABLES
-- ============================================================================

create table if not exists public.risk_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('stock', 'portfolio', 'sector', 'market', 'country')),
  entity_id uuid,
  symbol text,
  analysis_period text not null default '1Y',
  calculation_method text not null,
  volatility_annualized numeric(10, 6),
  beta numeric(10, 6),
  sharpe_ratio numeric(10, 6),
  sortino_ratio numeric(10, 6),
  max_drawdown_percent numeric(10, 4),
  var_95 numeric(18, 6),
  var_99 numeric(18, 6),
  expected_shortfall_95 numeric(18, 6),
  currency text not null default 'INR' check (char_length(currency) = 3),
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  calculated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists risk_metrics_user_id_idx on public.risk_metrics (user_id);
create index if not exists risk_metrics_entity_idx on public.risk_metrics (entity_type, entity_id);

create table if not exists public.risk_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('stock', 'portfolio', 'company', 'sector', 'country')),
  entity_id uuid,
  symbol text,
  risk_domain text not null check (risk_domain in ('market', 'credit', 'liquidity', 'political', 'climate', 'geopolitical', 'company', 'composite')),
  overall_score numeric(6, 2) not null check (overall_score >= 0 and overall_score <= 100),
  risk_level text not null check (risk_level in ('low', 'moderate', 'elevated', 'high', 'critical')),
  calculation_method text not null,
  summary text,
  assumptions text,
  analysis_period text not null default '1Y',
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  assessed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists risk_assessments_user_id_idx on public.risk_assessments (user_id);
create index if not exists risk_assessments_domain_idx on public.risk_assessments (risk_domain, assessed_at desc);

create trigger set_risk_assessments_updated_at
  before update on public.risk_assessments
  for each row execute function public.set_updated_at();

create table if not exists public.risk_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  risk_category text not null check (risk_category in ('market', 'credit', 'liquidity', 'political', 'climate', 'geopolitical', 'company', 'regulatory')),
  severity text not null check (severity in ('low', 'moderate', 'elevated', 'high', 'critical')),
  country text,
  region text,
  sector text,
  source_name text not null,
  source_url text,
  verification_status text not null default 'reported' check (verification_status in ('verified', 'reported', 'allegation', 'disputed')),
  data_source_id uuid references public.data_sources (id) on delete set null,
  event_timestamp timestamptz not null,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists risk_events_category_ts_idx on public.risk_events (risk_category, event_timestamp desc);
create index if not exists risk_events_data_source_id_idx on public.risk_events (data_source_id);

create table if not exists public.risk_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('stock', 'portfolio', 'sector', 'market', 'country')),
  entity_id uuid,
  symbol text,
  market_risk_score numeric(6, 2) check (market_risk_score between 0 and 100),
  credit_risk_score numeric(6, 2) check (credit_risk_score between 0 and 100),
  liquidity_risk_score numeric(6, 2) check (liquidity_risk_score between 0 and 100),
  political_risk_score numeric(6, 2) check (political_risk_score between 0 and 100),
  climate_risk_score numeric(6, 2) check (climate_risk_score between 0 and 100),
  geopolitical_risk_score numeric(6, 2) check (geopolitical_risk_score between 0 and 100),
  company_risk_score numeric(6, 2) check (company_risk_score between 0 and 100),
  composite_score numeric(6, 2) not null check (composite_score between 0 and 100),
  calculation_method text not null,
  scored_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists risk_scores_user_id_idx on public.risk_scores (user_id);
create index if not exists risk_scores_entity_idx on public.risk_scores (entity_type, entity_id, scored_at desc);

-- ============================================================================
-- 7. NEWS AND GLOBAL EVENTS TABLES
-- ============================================================================

create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  external_id text,
  title text not null,
  summary text,
  content_snippet text,
  category text not null check (category in ('market', 'corporate', 'macro', 'political', 'geopolitical', 'climate', 'regulatory')),
  publisher text not null,
  author text,
  source_url text not null,
  country text,
  language text not null default 'en',
  data_source_id uuid references public.data_sources (id) on delete set null,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  published_at timestamptz not null,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (source_url)
);

create index if not exists news_articles_category_published_idx on public.news_articles (category, published_at desc);
create index if not exists news_articles_data_source_id_idx on public.news_articles (data_source_id);

create table if not exists public.news_sentiment (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.news_articles (id) on delete cascade,
  company_id uuid references public.companies (id) on delete set null,
  symbol text,
  sentiment_label text not null check (sentiment_label in ('positive', 'neutral', 'negative', 'mixed')),
  sentiment_score numeric(6, 4) not null check (sentiment_score >= -1 and sentiment_score <= 1),
  expected_financial_impact text not null default 'uncertain' check (expected_financial_impact in ('positive', 'neutral', 'negative', 'mixed', 'uncertain')),
  confidence_score numeric(5, 4) check (confidence_score is null or (confidence_score >= 0 and confidence_score <= 1)),
  analysis_method text not null,
  analyzed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists news_sentiment_article_id_idx on public.news_sentiment (article_id);
create index if not exists news_sentiment_company_id_idx on public.news_sentiment (company_id);

create table if not exists public.global_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  event_type text not null check (event_type in ('political', 'geopolitical', 'climate', 'regulatory', 'macro', 'supply_chain')),
  severity text not null check (severity in ('low', 'moderate', 'elevated', 'high', 'critical')),
  country text,
  region text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  source_name text not null,
  source_url text,
  verification_status text not null default 'reported' check (verification_status in ('verified', 'reported', 'developing')),
  data_source_id uuid references public.data_sources (id) on delete set null,
  event_timestamp timestamptz not null,
  published_at timestamptz,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists global_events_type_ts_idx on public.global_events (event_type, event_timestamp desc);
create index if not exists global_events_country_idx on public.global_events (country);
create index if not exists global_events_data_source_id_idx on public.global_events (data_source_id);

create trigger set_global_events_updated_at
  before update on public.global_events
  for each row execute function public.set_updated_at();

create table if not exists public.event_company_mappings (
  id uuid primary key default gen_random_uuid(),
  global_event_id uuid not null references public.global_events (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  exposure_type text not null check (exposure_type in ('direct', 'indirect', 'supply_chain', 'revenue_market')),
  impact_direction text not null check (impact_direction in ('positive', 'negative', 'mixed', 'uncertain')),
  impact_score numeric(6, 2) check (impact_score is null or (impact_score >= 0 and impact_score <= 100)),
  rationale text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (global_event_id, company_id)
);

create index if not exists event_company_mappings_event_id_idx on public.event_company_mappings (global_event_id);
create index if not exists event_company_mappings_company_id_idx on public.event_company_mappings (company_id);

create table if not exists public.event_sector_mappings (
  id uuid primary key default gen_random_uuid(),
  global_event_id uuid not null references public.global_events (id) on delete cascade,
  sector_name text not null,
  exposure_type text not null check (exposure_type in ('direct', 'indirect', 'supply_chain', 'regulatory')),
  impact_direction text not null check (impact_direction in ('positive', 'negative', 'mixed', 'uncertain')),
  impact_score numeric(6, 2) check (impact_score is null or (impact_score >= 0 and impact_score <= 100)),
  rationale text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (global_event_id, sector_name)
);

create index if not exists event_sector_mappings_event_id_idx on public.event_sector_mappings (global_event_id);

create table if not exists public.country_risk_assessments (
  id uuid primary key default gen_random_uuid(),
  country_code text not null,
  country_name text not null,
  region text not null,
  political_risk_score numeric(6, 2) check (political_risk_score between 0 and 100),
  geopolitical_risk_score numeric(6, 2) check (geopolitical_risk_score between 0 and 100),
  climate_risk_score numeric(6, 2) check (climate_risk_score between 0 and 100),
  economic_risk_score numeric(6, 2) check (economic_risk_score between 0 and 100),
  composite_risk_score numeric(6, 2) not null check (composite_risk_score between 0 and 100),
  risk_level text not null check (risk_level in ('low', 'moderate', 'elevated', 'high', 'critical')),
  summary text,
  data_source_id uuid references public.data_sources (id) on delete set null,
  assessed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (country_code)
);

create index if not exists country_risk_assessments_region_idx on public.country_risk_assessments (region);
create index if not exists country_risk_assessments_data_source_id_idx on public.country_risk_assessments (data_source_id);

create trigger set_country_risk_assessments_updated_at
  before update on public.country_risk_assessments
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. AI INTELLIGENCE TABLES
-- ============================================================================

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  context_type text not null default 'general' check (context_type in ('general', 'stock', 'portfolio', 'event', 'scenario')),
  context_symbol text,
  portfolio_id uuid references public.portfolios (id) on delete set null,
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists ai_conversations_user_id_idx on public.ai_conversations (user_id, updated_at desc);
create index if not exists ai_conversations_portfolio_id_idx on public.ai_conversations (portfolio_id);

create trigger set_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  model_name text,
  facts_section text,
  analysis_section text,
  uncertainty_note text,
  token_count integer check (token_count is null or token_count >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists ai_messages_conversation_id_idx on public.ai_messages (conversation_id, created_at asc);

create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('stock', 'portfolio', 'news', 'event', 'scenario')),
  entity_id uuid,
  symbol text,
  analysis_type text not null,
  model_name text not null,
  executive_summary text not null,
  factual_observations jsonb not null default '[]'::jsonb,
  risk_interpretation text,
  uncertainty_disclosure text,
  is_public boolean not null default false,
  generated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists ai_analyses_user_id_idx on public.ai_analyses (user_id);
create index if not exists ai_analyses_entity_idx on public.ai_analyses (entity_type, entity_id);

create table if not exists public.ai_source_citations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.ai_messages (id) on delete cascade,
  analysis_id uuid references public.ai_analyses (id) on delete cascade,
  source_title text not null,
  source_type text not null check (source_type in ('market_data', 'financial_statement', 'news', 'global_event', 'calculation', 'filing')),
  source_url text,
  published_at timestamptz,
  excerpt text,
  created_at timestamptz not null default timezone('utc', now()),
  check (message_id is not null or analysis_id is not null)
);

create index if not exists ai_source_citations_message_id_idx on public.ai_source_citations (message_id);
create index if not exists ai_source_citations_analysis_id_idx on public.ai_source_citations (analysis_id);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  conversation_id uuid references public.ai_conversations (id) on delete set null,
  model_name text not null,
  prompt_tokens integer not null default 0 check (prompt_tokens >= 0),
  completion_tokens integer not null default 0 check (completion_tokens >= 0),
  total_tokens integer not null default 0 check (total_tokens >= 0),
  estimated_cost_usd numeric(12, 6),
  status text not null default 'succeeded' check (status in ('succeeded', 'rate_limited', 'failed')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists ai_usage_logs_user_id_idx on public.ai_usage_logs (user_id, created_at desc);
create index if not exists ai_usage_logs_conversation_id_idx on public.ai_usage_logs (conversation_id);

-- ============================================================================
-- 9. SCENARIO AND STRESS TESTING TABLES
-- ============================================================================

create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  portfolio_id uuid references public.portfolios (id) on delete set null,
  name text not null,
  description text,
  scenario_type text not null check (scenario_type in ('bullish', 'base', 'bearish', 'macro_shock', 'custom', 'historical')),
  is_template boolean not null default false,
  interest_rate_shock_bps numeric(10, 2) default 0,
  inflation_shock_pct numeric(8, 4) default 0,
  equity_market_shock_pct numeric(8, 4) default 0,
  fx_shock_pct numeric(8, 4) default 0,
  commodity_shock_pct numeric(8, 4) default 0,
  assumptions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists scenarios_user_id_idx on public.scenarios (user_id);
create index if not exists scenarios_portfolio_id_idx on public.scenarios (portfolio_id);

create trigger set_scenarios_updated_at
  before update on public.scenarios
  for each row execute function public.set_updated_at();

create table if not exists public.stress_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  scenario_id uuid references public.scenarios (id) on delete set null,
  name text not null,
  test_type text not null check (test_type in ('historical_crisis', 'hypothetical_shock', 'monte_carlo', 'sensitivity')),
  calculation_method text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  executed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists stress_tests_user_id_idx on public.stress_tests (user_id);
create index if not exists stress_tests_portfolio_id_idx on public.stress_tests (portfolio_id);
create index if not exists stress_tests_scenario_id_idx on public.stress_tests (scenario_id);

create trigger set_stress_tests_updated_at
  before update on public.stress_tests
  for each row execute function public.set_updated_at();

create table if not exists public.stress_test_results (
  id uuid primary key default gen_random_uuid(),
  stress_test_id uuid not null references public.stress_tests (id) on delete cascade,
  baseline_value numeric(20, 4) not null,
  stressed_value numeric(20, 4) not null,
  estimated_loss numeric(20, 4) not null,
  estimated_loss_percent numeric(10, 4) not null,
  stressed_var_95 numeric(20, 4),
  currency text not null default 'INR' check (char_length(currency) = 3),
  sector_breakdown jsonb not null default '{}'::jsonb,
  assumptions_summary text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists stress_test_results_test_id_idx on public.stress_test_results (stress_test_id);

-- ============================================================================
-- 10. REPORTS AND ALERTS TABLES
-- ============================================================================

create table if not exists public.risk_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  portfolio_id uuid references public.portfolios (id) on delete set null,
  title text not null,
  report_type text not null check (report_type in ('stock_research', 'portfolio_risk', 'scenario_summary', 'global_risk_brief')),
  subject_symbol text,
  analysis_period text not null default '1Y',
  executive_summary text,
  report_payload jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'generated', 'archived')),
  generated_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists risk_reports_user_id_idx on public.risk_reports (user_id, created_at desc);
create index if not exists risk_reports_portfolio_id_idx on public.risk_reports (portfolio_id);

create trigger set_risk_reports_updated_at
  before update on public.risk_reports
  for each row execute function public.set_updated_at();

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  portfolio_id uuid references public.portfolios (id) on delete set null,
  symbol text,
  title text not null,
  alert_type text not null check (alert_type in ('price_threshold', 'volatility_spike', 'var_breach', 'risk_score', 'news_sentiment', 'geopolitical_event', 'climate_event')),
  condition_operator text not null check (condition_operator in ('gt', 'gte', 'lt', 'lte', 'eq', 'event_match')),
  threshold_value numeric(18, 6),
  severity text not null default 'moderate' check (severity in ('low', 'moderate', 'elevated', 'high', 'critical')),
  is_active boolean not null default true,
  last_triggered_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists alerts_user_id_idx on public.alerts (user_id);
create index if not exists alerts_portfolio_id_idx on public.alerts (portfolio_id);

create trigger set_alerts_updated_at
  before update on public.alerts
  for each row execute function public.set_updated_at();

create table if not exists public.alert_history (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.alerts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  message text not null,
  observed_value numeric(18, 6),
  severity text not null check (severity in ('low', 'moderate', 'elevated', 'high', 'critical')),
  is_read boolean not null default false,
  triggered_at timestamptz not null default timezone('utc', now()),
  acknowledged_at timestamptz
);

create index if not exists alert_history_alert_id_idx on public.alert_history (alert_id);
create index if not exists alert_history_user_id_idx on public.alert_history (user_id, triggered_at desc);
