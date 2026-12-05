-- RiskVision AI — Phase 2 Migration 003
-- Row Level Security (RLS) Policies & Role Grants

-- Ensure schema usage & explicit role grants
grant usage on schema public to anon, authenticated;

-- ============================================================================
-- ENABLE RLS ON ALL PUBLIC TABLES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.notification_preferences enable row level security;

alter table public.data_sources enable row level security;
alter table public.data_ingestion_logs enable row level security;

alter table public.companies enable row level security;
alter table public.stock_symbols enable row level security;
alter table public.market_indices enable row level security;
alter table public.historical_prices enable row level security;
alter table public.stock_fundamentals enable row level security;
alter table public.economic_indicators enable row level security;

alter table public.portfolios enable row level security;
alter table public.portfolio_holdings enable row level security;
alter table public.portfolio_transactions enable row level security;

alter table public.watchlists enable row level security;
alter table public.watchlist_items enable row level security;

alter table public.risk_metrics enable row level security;
alter table public.risk_assessments enable row level security;
alter table public.risk_events enable row level security;
alter table public.risk_scores enable row level security;

alter table public.news_articles enable row level security;
alter table public.news_sentiment enable row level security;
alter table public.global_events enable row level security;
alter table public.event_company_mappings enable row level security;
alter table public.event_sector_mappings enable row level security;
alter table public.country_risk_assessments enable row level security;

alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.ai_source_citations enable row level security;
alter table public.ai_usage_logs enable row level security;

alter table public.scenarios enable row level security;
alter table public.stress_tests enable row level security;
alter table public.stress_test_results enable row level security;

alter table public.risk_reports enable row level security;
alter table public.alerts enable row level security;
alter table public.alert_history enable row level security;

-- ============================================================================
-- TABLE GRANTS
-- ============================================================================

grant select on
  public.data_sources,
  public.companies,
  public.stock_symbols,
  public.market_indices,
  public.historical_prices,
  public.stock_fundamentals,
  public.economic_indicators,
  public.risk_events,
  public.news_articles,
  public.news_sentiment,
  public.global_events,
  public.event_company_mappings,
  public.event_sector_mappings,
  public.country_risk_assessments
to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.user_preferences,
  public.notification_preferences,
  public.portfolios,
  public.portfolio_holdings,
  public.portfolio_transactions,
  public.watchlists,
  public.watchlist_items,
  public.risk_metrics,
  public.risk_assessments,
  public.risk_scores,
  public.ai_conversations,
  public.ai_messages,
  public.ai_analyses,
  public.ai_source_citations,
  public.ai_usage_logs,
  public.scenarios,
  public.stress_tests,
  public.stress_test_results,
  public.risk_reports,
  public.alerts,
  public.alert_history
to authenticated;

-- ============================================================================
-- 1. USER & ACCOUNT POLICIES (strict user ownership)
-- ============================================================================

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "user_preferences_all_own" on public.user_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "notification_preferences_all_own" on public.notification_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 2. PUBLIC REFERENCE & MARKET INTELLIGENCE POLICIES (read-only for clients)
-- ============================================================================

create policy "data_sources_public_read" on public.data_sources
  for select to anon, authenticated
  using (true);

create policy "companies_public_read" on public.companies
  for select to anon, authenticated
  using (true);

create policy "stock_symbols_public_read" on public.stock_symbols
  for select to anon, authenticated
  using (true);

create policy "market_indices_public_read" on public.market_indices
  for select to anon, authenticated
  using (true);

create policy "historical_prices_public_read" on public.historical_prices
  for select to anon, authenticated
  using (true);

create policy "stock_fundamentals_public_read" on public.stock_fundamentals
  for select to anon, authenticated
  using (true);

create policy "economic_indicators_public_read" on public.economic_indicators
  for select to anon, authenticated
  using (true);

create policy "risk_events_public_read" on public.risk_events
  for select to anon, authenticated
  using (true);

create policy "news_articles_public_read" on public.news_articles
  for select to anon, authenticated
  using (true);

create policy "news_sentiment_public_read" on public.news_sentiment
  for select to anon, authenticated
  using (true);

create policy "global_events_public_read" on public.global_events
  for select to anon, authenticated
  using (true);

create policy "event_company_mappings_public_read" on public.event_company_mappings
  for select to anon, authenticated
  using (true);

create policy "event_sector_mappings_public_read" on public.event_sector_mappings
  for select to anon, authenticated
  using (true);

create policy "country_risk_assessments_public_read" on public.country_risk_assessments
  for select to anon, authenticated
  using (true);

-- Note: data_ingestion_logs intentionally has no anon/authenticated policies (server-side service role only).

-- ============================================================================
-- 3. PORTFOLIO POLICIES (user ownership + parent check)
-- ============================================================================

create policy "portfolios_all_own" on public.portfolios
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "portfolio_holdings_all_own" on public.portfolio_holdings
  for all to authenticated
  using (
    exists (
      select 1 from public.portfolios p
      where p.id = portfolio_holdings.portfolio_id
        and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.portfolios p
      where p.id = portfolio_holdings.portfolio_id
        and p.user_id = (select auth.uid())
    )
  );

create policy "portfolio_transactions_all_own" on public.portfolio_transactions
  for all to authenticated
  using (
    exists (
      select 1 from public.portfolios p
      where p.id = portfolio_transactions.portfolio_id
        and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.portfolios p
      where p.id = portfolio_transactions.portfolio_id
        and p.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 4. WATCHLIST POLICIES
-- ============================================================================

create policy "watchlists_all_own" on public.watchlists
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "watchlist_items_all_own" on public.watchlist_items
  for all to authenticated
  using (
    exists (
      select 1 from public.watchlists w
      where w.id = watchlist_items.watchlist_id
        and w.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.watchlists w
      where w.id = watchlist_items.watchlist_id
        and w.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 5. RISK ANALYTICS POLICIES (system baseline readable, private rows user-owned)
-- ============================================================================

create policy "risk_metrics_select_public_or_own" on public.risk_metrics
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

create policy "risk_metrics_insert_own" on public.risk_metrics
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "risk_metrics_update_own" on public.risk_metrics
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "risk_metrics_delete_own" on public.risk_metrics
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "risk_assessments_select_public_or_own" on public.risk_assessments
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

create policy "risk_assessments_insert_own" on public.risk_assessments
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "risk_assessments_update_own" on public.risk_assessments
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "risk_assessments_delete_own" on public.risk_assessments
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "risk_scores_select_public_or_own" on public.risk_scores
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

create policy "risk_scores_insert_own" on public.risk_scores
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "risk_scores_update_own" on public.risk_scores
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "risk_scores_delete_own" on public.risk_scores
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 6. AI POLICIES
-- ============================================================================

create policy "ai_conversations_all_own" on public.ai_conversations
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "ai_messages_all_own" on public.ai_messages
  for all to authenticated
  using (
    exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id
        and c.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id
        and c.user_id = (select auth.uid())
    )
  );

create policy "ai_analyses_select_public_or_own" on public.ai_analyses
  for select to authenticated
  using (is_public = true or (select auth.uid()) = user_id);

create policy "ai_analyses_insert_own" on public.ai_analyses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "ai_analyses_update_own" on public.ai_analyses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "ai_analyses_delete_own" on public.ai_analyses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "ai_source_citations_select_own" on public.ai_source_citations
  for select to authenticated
  using (
    (message_id is not null and exists (
      select 1 from public.ai_messages m
      join public.ai_conversations c on c.id = m.conversation_id
      where m.id = ai_source_citations.message_id
        and c.user_id = (select auth.uid())
    ))
    or
    (analysis_id is not null and exists (
      select 1 from public.ai_analyses a
      where a.id = ai_source_citations.analysis_id
        and (a.is_public = true or a.user_id = (select auth.uid()))
    ))
  );

create policy "ai_source_citations_insert_own" on public.ai_source_citations
  for insert to authenticated
  with check (
    (message_id is not null and exists (
      select 1 from public.ai_messages m
      join public.ai_conversations c on c.id = m.conversation_id
      where m.id = ai_source_citations.message_id
        and c.user_id = (select auth.uid())
    ))
    or
    (analysis_id is not null and exists (
      select 1 from public.ai_analyses a
      where a.id = ai_source_citations.analysis_id
        and a.user_id = (select auth.uid())
    ))
  );

create policy "ai_usage_logs_select_own" on public.ai_usage_logs
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "ai_usage_logs_insert_own" on public.ai_usage_logs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 7. SCENARIO & STRESS TEST POLICIES
-- ============================================================================

create policy "scenarios_select_template_or_own" on public.scenarios
  for select to authenticated
  using (is_template = true or (select auth.uid()) = user_id);

create policy "scenarios_insert_own" on public.scenarios
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "scenarios_update_own" on public.scenarios
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "scenarios_delete_own" on public.scenarios
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "stress_tests_all_own" on public.stress_tests
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "stress_test_results_all_own" on public.stress_test_results
  for all to authenticated
  using (
    exists (
      select 1 from public.stress_tests st
      where st.id = stress_test_results.stress_test_id
        and st.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.stress_tests st
      where st.id = stress_test_results.stress_test_id
        and st.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 8. REPORTS & ALERTS POLICIES
-- ============================================================================

create policy "risk_reports_all_own" on public.risk_reports
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "alerts_all_own" on public.alerts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "alert_history_all_own" on public.alert_history
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
