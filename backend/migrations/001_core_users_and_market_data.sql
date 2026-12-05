-- RiskVision AI — Phase 2 Migration 001
-- Core User Account, Data Management, and Financial Market Reference Tables

create extension if not exists pgcrypto with schema extensions;

-- Shared updated_at trigger function (hardened search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. USER AND ACCOUNT TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'analyst' check (role in ('analyst', 'portfolio_manager', 'researcher', 'investor', 'admin')),
  organization text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_email_idx on public.profiles (email);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  default_market text not null default 'GLOBAL' check (default_market in ('IN', 'US', 'GLOBAL')),
  default_currency text not null default 'INR' check (default_currency in ('INR', 'USD', 'EUR', 'GBP')),
  theme text not null default 'light' check (theme in ('light')),
  default_timeframe text not null default '6M' check (default_timeframe in ('1D', '1W', '1M', '3M', '6M', '1Y', '5Y')),
  sidebar_collapsed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists user_preferences_user_id_idx on public.user_preferences (user_id);

create trigger set_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email_alerts_enabled boolean not null default true,
  in_app_alerts_enabled boolean not null default true,
  price_alert_enabled boolean not null default true,
  risk_threshold_alert_enabled boolean not null default true,
  geopolitical_alert_enabled boolean not null default true,
  climate_alert_enabled boolean not null default true,
  daily_digest_enabled boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists notification_preferences_user_id_idx on public.notification_preferences (user_id);

create trigger set_notification_preferences_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- Auto-create profile and default preference records when a user signs up in Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. DATA MANAGEMENT TABLES
-- ============================================================================

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  provider_key text not null unique,
  provider_name text not null,
  category text not null check (category in ('market_data', 'fundamentals', 'news', 'climate', 'economic', 'geopolitical', 'ai')),
  base_url text,
  pricing_tier text not null default 'configurable' check (pricing_tier in ('free', 'freemium', 'paid', 'enterprise', 'configurable')),
  is_active boolean not null default true,
  attribution_text text,
  rate_limit_per_minute integer check (rate_limit_per_minute is null or rate_limit_per_minute > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger set_data_sources_updated_at
  before update on public.data_sources
  for each row execute function public.set_updated_at();

create table if not exists public.data_ingestion_logs (
  id uuid primary key default gen_random_uuid(),
  data_source_id uuid references public.data_sources (id) on delete set null,
  job_name text not null,
  entity_type text not null,
  status text not null check (status in ('started', 'succeeded', 'partial', 'failed')),
  records_processed integer not null default 0 check (records_processed >= 0),
  records_failed integer not null default 0 check (records_failed >= 0),
  error_message text,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists data_ingestion_logs_source_id_idx on public.data_ingestion_logs (data_source_id);
create index if not exists data_ingestion_logs_status_started_idx on public.data_ingestion_logs (status, started_at desc);

-- ============================================================================
-- 3. FINANCIAL MARKET DATA TABLES
-- ============================================================================

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  isin text unique,
  cik text,
  sector text not null,
  industry text,
  country text not null,
  headquarters text,
  website_url text,
  description text,
  employee_count integer check (employee_count is null or employee_count >= 0),
  founded_year integer check (founded_year is null or founded_year >= 1600),
  data_source_id uuid references public.data_sources (id) on delete set null,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists companies_sector_idx on public.companies (sector);
create index if not exists companies_country_idx on public.companies (country);
create index if not exists companies_data_source_id_idx on public.companies (data_source_id);

create trigger set_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

create table if not exists public.stock_symbols (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  symbol text not null,
  exchange text not null,
  country text not null,
  currency text not null check (char_length(currency) = 3),
  asset_type text not null default 'equity' check (asset_type in ('equity', 'etf', 'adr', 'index_component')),
  is_primary boolean not null default true,
  is_active boolean not null default true,
  data_source_id uuid references public.data_sources (id) on delete set null,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (symbol, exchange)
);

create index if not exists stock_symbols_company_id_idx on public.stock_symbols (company_id);
create index if not exists stock_symbols_symbol_idx on public.stock_symbols (symbol);
create index if not exists stock_symbols_data_source_id_idx on public.stock_symbols (data_source_id);

create trigger set_stock_symbols_updated_at
  before update on public.stock_symbols
  for each row execute function public.set_updated_at();

create table if not exists public.market_indices (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  name text not null,
  exchange text not null,
  region text not null check (region in ('IN', 'US', 'EU', 'APAC', 'GLOBAL')),
  currency text not null check (char_length(currency) = 3),
  current_value numeric(18, 4),
  change_absolute numeric(18, 4),
  change_percent numeric(10, 4),
  market_status text not null default 'closed' check (market_status in ('open', 'closed', 'pre_market', 'after_hours', 'holiday')),
  data_source_id uuid references public.data_sources (id) on delete set null,
  source_url text,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  published_at timestamptz,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (symbol, exchange)
);

create index if not exists market_indices_region_idx on public.market_indices (region);
create index if not exists market_indices_data_source_id_idx on public.market_indices (data_source_id);

create trigger set_market_indices_updated_at
  before update on public.market_indices
  for each row execute function public.set_updated_at();

create table if not exists public.historical_prices (
  id uuid primary key default gen_random_uuid(),
  stock_symbol_id uuid not null references public.stock_symbols (id) on delete cascade,
  price_date date not null,
  open_price numeric(18, 6) not null,
  high_price numeric(18, 6) not null,
  low_price numeric(18, 6) not null,
  close_price numeric(18, 6) not null,
  adjusted_close numeric(18, 6),
  volume bigint not null default 0 check (volume >= 0),
  currency text not null check (char_length(currency) = 3),
  data_source_id uuid references public.data_sources (id) on delete set null,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (stock_symbol_id, price_date)
);

create index if not exists historical_prices_symbol_date_idx on public.historical_prices (stock_symbol_id, price_date desc);
create index if not exists historical_prices_data_source_id_idx on public.historical_prices (data_source_id);

create table if not exists public.stock_fundamentals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  stock_symbol_id uuid references public.stock_symbols (id) on delete set null,
  fiscal_period text not null,
  period_end_date date not null,
  currency text not null check (char_length(currency) = 3),
  market_cap numeric(22, 2),
  pe_ratio numeric(14, 4),
  pb_ratio numeric(14, 4),
  debt_to_equity numeric(14, 4),
  roe_percent numeric(10, 4),
  roa_percent numeric(10, 4),
  revenue numeric(22, 2),
  net_income numeric(22, 2),
  ebitda numeric(22, 2),
  free_cash_flow numeric(22, 2),
  dividend_yield_percent numeric(10, 4),
  current_ratio numeric(10, 4),
  interest_coverage numeric(14, 4),
  data_source_id uuid references public.data_sources (id) on delete set null,
  source_url text,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  published_at timestamptz,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (company_id, fiscal_period, period_end_date)
);

create index if not exists stock_fundamentals_company_idx on public.stock_fundamentals (company_id, period_end_date desc);
create index if not exists stock_fundamentals_symbol_idx on public.stock_fundamentals (stock_symbol_id);
create index if not exists stock_fundamentals_data_source_id_idx on public.stock_fundamentals (data_source_id);

create trigger set_stock_fundamentals_updated_at
  before update on public.stock_fundamentals
  for each row execute function public.set_updated_at();

create table if not exists public.economic_indicators (
  id uuid primary key default gen_random_uuid(),
  indicator_code text not null,
  name text not null,
  country text not null,
  category text not null check (category in ('inflation', 'interest_rate', 'gdp', 'employment', 'fx', 'trade', 'commodity', 'other')),
  value numeric(18, 6) not null,
  unit text not null,
  observation_date date not null,
  frequency text not null default 'monthly' check (frequency in ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
  data_source_id uuid references public.data_sources (id) on delete set null,
  source_url text,
  data_quality_status text not null default 'verified' check (data_quality_status in ('verified', 'provisional', 'sample', 'stale')),
  published_at timestamptz,
  retrieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (indicator_code, country, observation_date)
);

create index if not exists economic_indicators_country_date_idx on public.economic_indicators (country, observation_date desc);
create index if not exists economic_indicators_data_source_id_idx on public.economic_indicators (data_source_id);
