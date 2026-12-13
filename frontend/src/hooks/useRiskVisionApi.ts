import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import type {
  AlertRecord,
  ApiEnvelope,
  HoldingRecord,
  PaginatedResult,
  PortfolioRecord,
  RiskReportRecord,
  ScenarioRecord,
  WatchlistItemRecord,
  WatchlistRecord,
} from '@/types';

export function usePortfolios() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['portfolios'],
    queryFn: () => apiGet<PaginatedResult<PortfolioRecord>>('/portfolios?page=1&page_size=25'),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function usePortfolioHoldings(portfolioId: string | null) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['portfolio-holdings', portfolioId],
    queryFn: () =>
      apiGet<PaginatedResult<HoldingRecord>>(`/portfolios/${portfolioId}/holdings?page=1&page_size=50`),
    enabled: isAuthenticated && Boolean(portfolioId),
    retry: false,
  });
}

export function useCreatePortfolio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      base_currency: string;
      benchmark_symbol?: string;
    }) => apiPost<ApiEnvelope<PortfolioRecord>>('/portfolios', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['portfolios'] });
    },
  });
}

export function useAddHolding(portfolioId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      symbol: string;
      exchange: string;
      asset_name: string;
      sector?: string;
      quantity: number;
      average_buy_price: number;
      currency: string;
    }) => apiPost<ApiEnvelope<HoldingRecord>>(`/portfolios/${portfolioId}/holdings`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['portfolio-holdings', portfolioId] });
    },
  });
}

export function useUpdateHolding(portfolioId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      holdingId,
      payload,
    }: {
      holdingId: string;
      payload: { quantity?: number; average_buy_price?: number; sector?: string; notes?: string };
    }) => apiPatch<ApiEnvelope<HoldingRecord>>(`/portfolios/${portfolioId}/holdings/${holdingId}`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['portfolio-holdings', portfolioId] });
    },
  });
}

export function useDeleteHolding(portfolioId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (holdingId: string) =>
      apiDelete(`/portfolios/${portfolioId}/holdings/${holdingId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['portfolio-holdings', portfolioId] });
    },
  });
}

export function useWatchlists() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['watchlists'],
    queryFn: () => apiGet<PaginatedResult<WatchlistRecord>>('/watchlists?page=1&page_size=20'),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useWatchlistItems(watchlistId: string | null) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['watchlist-items', watchlistId],
    queryFn: () =>
      apiGet<PaginatedResult<WatchlistItemRecord>>(`/watchlists/${watchlistId}/items?page=1&page_size=50`),
    enabled: isAuthenticated && Boolean(watchlistId),
    retry: false,
  });
}

export function useCreateWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      apiPost<ApiEnvelope<WatchlistRecord>>('/watchlists', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

export function useAddWatchlistItem(watchlistId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      symbol: string;
      exchange: string;
      target_price?: number;
      risk_threshold?: number;
      notes?: string;
    }) => apiPost<ApiEnvelope<WatchlistItemRecord>>(`/watchlists/${watchlistId}/items`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['watchlist-items', watchlistId] });
    },
  });
}

export function useDeleteWatchlistItem(watchlistId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiDelete(`/watchlists/${watchlistId}/items/${itemId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['watchlist-items', watchlistId] });
    },
  });
}

export function useScenarios() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['scenarios'],
    queryFn: () => apiGet<PaginatedResult<ScenarioRecord>>('/scenarios?page=1&page_size=25'),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useCreateScenario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      scenario_type: string;
      interest_rate_shock_bps: number;
      inflation_shock_pct: number;
      equity_market_shock_pct: number;
      fx_shock_pct: number;
      commodity_shock_pct: number;
    }) => apiPost<ApiEnvelope<ScenarioRecord>>('/scenarios', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['scenarios'] });
    },
  });
}

export function useRiskReports() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['risk-reports'],
    queryFn: () => apiGet<PaginatedResult<RiskReportRecord>>('/reports?page=1&page_size=25'),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useCreateRiskReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      title: string;
      report_type: string;
      subject_symbol?: string;
      analysis_period: string;
      executive_summary?: string;
    }) => apiPost<ApiEnvelope<RiskReportRecord>>('/reports', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['risk-reports'] });
    },
  });
}

export function useAlerts() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['alerts'],
    queryFn: () => apiGet<PaginatedResult<AlertRecord>>('/alerts?page=1&page_size=25'),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useCreateAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      title: string;
      symbol?: string;
      alert_type: string;
      condition_operator: string;
      threshold_value?: number;
      severity: string;
    }) => apiPost<ApiEnvelope<AlertRecord>>('/alerts', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}

export function useDeleteAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (alertId: string) => apiDelete(`/alerts/${alertId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}

// --- Phase 4 & 5 Quantitative Analytics & Global Intelligence Queries ---

export interface StockBackendAnalytics {
  available?: boolean;
  status_message?: string;
  symbol: string;
  exchange: string;
  currency?: string;
  latest_price: number | null;
  previous_close: number | null;
  bars: { timestamp: string; open: number; high: number; low: number; close: number; volume: number }[];
  performance: {
    total_return_percent: number;
    cagr_percent: number;
    benchmark_relative_return: number | null;
    best_period_return: number;
    worst_period_return: number;
    recovery_duration_periods: number | null;
  } | null;
  volatility: {
    annualized_volatility_percent: number;
    period_volatility: number;
    rolling_annualized_volatility: number[];
    trading_periods_per_year: number;
  } | null;
  drawdown: {
    max_drawdown_percent: number;
    drawdown_magnitude_percent: number;
    drawdown_start_date: string;
    trough_date: string;
    recovery_date: string | null;
    recovery_duration_periods: number | null;
    drawdown_series: number[];
  } | null;
  sharpe: { sharpe_ratio: number | null; risk_free_rate: number } | null;
  liquidity: {
    average_daily_volume: number;
    average_daily_turnover: number;
    amihud_illiquidity_per_million: number | null;
    liquidity_trend_percent: number | null;
    bid_ask_spread_bps: number | null;
  } | null;
  risk_score: {
    score: number | null;
    classification: string | null;
    band_key?: string;
    data_coverage: number;
    methodology_version: string;
    methodology_notes?: string;
  } | null;
  freshness: {
    last_updated_at: string;
    provider_name: string;
    data_period: string;
    data_coverage: number;
    is_live: boolean;
    is_delayed: boolean;
    freshness_warning?: string | null;
  };
  warnings: string[];
}

export function useStockBackendAnalytics(symbol: string, exchange = 'NSE', period = '3M') {
  return useQuery({
    queryKey: ['stock-analytics', symbol.toUpperCase(), exchange.toUpperCase(), period.toUpperCase()],
    queryFn: () =>
      apiGet<{ success: boolean; data: StockBackendAnalytics }>(
        `/stocks/${encodeURIComponent(symbol)}/analytics?exchange=${encodeURIComponent(exchange)}&period=${encodeURIComponent(period)}`
      ),
    enabled: Boolean(symbol.trim()),
    retry: 1,
    staleTime: 60_000,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });
}

export function useBackendVarAndEs(
  returns: number[],
  method: 'historical' | 'parametric' | 'monte_carlo',
  confidenceLevel: number,
  holdingPeriodDays: number,
  portfolioValue = 100000
) {
  return useQuery({
    queryKey: ['var-es', returns.length, method, confidenceLevel, holdingPeriodDays, portfolioValue],
    queryFn: async () => {
      const payload = {
        returns,
        method,
        confidence_level: confidenceLevel,
        holding_period_days: holdingPeriodDays,
        portfolio_value: portfolioValue,
      };
      const [varRes, esRes] = await Promise.all([
        apiPost<{ success: boolean; value: number; details: Record<string, unknown>; meta: Record<string, unknown> }>(
          '/analytics/portfolio/var',
          payload
        ),
        apiPost<{ success: boolean; value: number; details: Record<string, unknown>; meta: Record<string, unknown> }>(
          '/analytics/portfolio/expected-shortfall',
          payload
        ),
      ]);
      return { varRes, esRes };
    },
    enabled: returns.length >= 2,
    retry: 1,
  });
}

export function useBackendPortfolioAnalytics(
  positions: { symbol: string; quantity: number; current_price: number; sector: string; asset_class: string; country: string }[],
  returnsBySymbol: Record<string, number[]>
) {
  return useQuery({
    queryKey: ['portfolio-analytics', positions.map((p) => `${p.symbol}:${p.quantity}`).join(',')],
    queryFn: () =>
      apiPost<{ success: boolean; value: number; details: Record<string, unknown>; meta: Record<string, unknown> }>(
        '/analytics/portfolio',
        {
          positions,
          returns_by_symbol: returnsBySymbol,
        }
      ),
    enabled: positions.length > 0,
    retry: 1,
  });
}

export interface NormalizedNewsRecord {
  external_id: string;
  title: string;
  summary: string | null;
  category: string;
  raw_category: string;
  publisher: string;
  source_url: string;
  country: string;
  sector: string | null;
  related_symbols: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  data_quality_status: string;
  published_at: string;
  retrieved_at: string;
  provider_name: string;
  is_delayed: boolean;
}

export function useNewsFeed(filters: {
  q?: string;
  category?: string;
  country?: string;
  sector?: string;
}) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.country && filters.country !== 'all') params.set('country', filters.country);
  if (filters.sector && filters.sector !== 'all') params.set('sector', filters.sector);

  return useQuery({
    queryKey: ['news-feed', filters],
    queryFn: () =>
      apiGet<{
        success: boolean;
        items: NormalizedNewsRecord[];
        total: number;
        freshness: Record<string, unknown>;
        warnings: string[];
      }>(`/news/feed?${params.toString()}`),
    retry: 1,
  });
}

export interface NormalizedGlobalEvent {
  title: string;
  summary: string;
  event_type: string;
  sub_category?: string | null;
  hazard_class?: string | null;
  severity: 'low' | 'moderate' | 'elevated' | 'high' | 'critical';
  country: string;
  region: string;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  source_name: string;
  source_url?: string | null;
  verification_status?: string;
  detailed_verification_status: string;
  affected_sectors: string[];
  related_companies: string[];
  evidence_note?: string | null;
  event_timestamp: string;
}

export function useGlobalEventsFeed(eventType?: string, country?: string) {
  const params = new URLSearchParams();
  if (eventType && eventType !== 'all') params.set('event_type', eventType);
  if (country && country !== 'all') params.set('country', country);

  return useQuery({
    queryKey: ['events-feed', eventType, country],
    queryFn: () =>
      apiGet<{
        success: boolean;
        items: NormalizedGlobalEvent[];
        total: number;
        freshness: Record<string, unknown>;
        warnings: string[];
      }>(`/events/feed?${params.toString()}`),
    retry: 1,
  });
}

export function useCountryRiskFeed() {
  return useQuery({
    queryKey: ['country-risk-feed'],
    queryFn: () =>
      apiGet<{
        success: boolean;
        items: {
          country_code: string;
          country_name: string;
          region: string;
          political_risk_score: number;
          geopolitical_risk_score: number;
          climate_risk_score: number;
          economic_risk_score: number;
          composite_risk_score: number;
          risk_level: 'low' | 'moderate' | 'elevated' | 'high' | 'critical';
        }[];
        total: number;
        freshness: Record<string, unknown>;
      }>('/events/country-risk-feed'),
    retry: 1,
  });
}

export function useMacroIndicatorsFeed() {
  return useQuery({
    queryKey: ['macro-feed'],
    queryFn: () =>
      apiGet<{
        success: boolean;
        items: {
          indicator_code: string;
          name: string;
          country: string;
          category: string;
          value: number;
          unit: string;
          observation_date: string;
        }[];
        total: number;
        freshness: Record<string, unknown>;
      }>('/market/macro-feed'),
    retry: 1,
  });
}

// ============================================================================
// Phase 6: OpenAI Financial & Global Risk Intelligence Types & Hooks
// ============================================================================

export interface TrustedSourceCitation {
  publisher: string;
  title: string;
  published_at: string;
  source_url: string | null;
  retrieved_at: string;
  source_type: string;
}

export interface StockExecutiveSummarySection {
  company_overview: string;
  historical_performance_summary: string;
  current_financial_position: string;
  volatility_assessment: string;
  financial_health_assessment: string;
  positive_factors: string[];
  negative_factors: string[];
  main_risks: string[];
  uncertainties: string[];
}

export interface StockHistoricalPerformanceSection {
  narrative: string;
  major_movements: string[];
  strong_and_weak_periods: string;
  volatility_changes: string;
  drawdown_and_recovery: string;
  benchmark_comparison: string;
}

export interface StockFinancialHealthSection {
  revenue_and_earnings: string;
  profitability: string;
  debt_and_leverage: string;
  cashflow_and_liquidity: string;
  valuation: string;
  overall_stability: string;
}

export interface StockNewsImpactItem {
  headline: string;
  sentiment: 'positive' | 'negative' | 'neutral' | 'mixed';
  potential_impact: 'potentially_positive' | 'potentially_negative' | 'limited' | 'uncertain';
  what_happened: string;
  why_it_matters: string;
  affected_operations: string;
  affected_financial_metrics: string;
  short_term_impact: string;
  long_term_impact: string;
  supporting_evidence: string;
  contradictory_evidence: string;
  confidence_and_uncertainty: string;
}

export interface ExternalRiskSection {
  summary: string;
  key_drivers: string[];
  company_exposure: string;
  financial_implications: string;
  evidence_status: string;
  uncertainty: string;
}

export interface ClimateRiskSection extends ExternalRiskSection {
  physical_risks: string;
  transition_risks: string;
}

export interface PotentialLossSection {
  observed_historical_losses: string;
  hypothetical_tail_estimates: string;
  major_downside_risks: string[];
  distinction_note: string;
}

export interface ScenarioBlock {
  assumptions: string[];
  supporting_factors: string[];
  negative_factors: string[];
  potential_catalysts: string[];
  main_risks: string[];
  short_term_outlook: string;
  medium_term_outlook: string;
  long_term_outlook: string;
}

export interface StockIntelligenceResponse {
  analysis_id: string;
  company: string;
  symbol: string;
  exchange: string;
  analysis_timestamp: string;
  prompt_version: string;
  model_name: string;
  cached: boolean;
  data_coverage: number;
  executive_summary: StockExecutiveSummarySection;
  historical_performance: StockHistoricalPerformanceSection;
  financial_health: StockFinancialHealthSection;
  news_analysis: StockNewsImpactItem[];
  political_risk: ExternalRiskSection;
  geopolitical_risk: ExternalRiskSection;
  climate_risk: ClimateRiskSection;
  potential_losses: PotentialLossSection;
  bullish_scenario: ScenarioBlock;
  base_scenario: ScenarioBlock;
  bearish_scenario: ScenarioBlock;
  key_watchpoints: string[];
  source_citations: TrustedSourceCitation[];
  confidence_level: 'high' | 'moderate' | 'low';
  limitations: string[];
  disclaimer: string;
  usage: Record<string, unknown>;
}

export interface DomainInsightModel {
  executive_summary: string;
  factual_observations: string[];
  analytical_interpretation: string;
  financial_implications: string;
  supporting_evidence: string[];
  contradictory_or_missing_evidence: string[];
  key_watchpoints: string[];
  confidence_level: 'high' | 'moderate' | 'low';
  uncertainty_disclosure: string;
}

export interface DomainInsightResponse {
  analysis_id: string;
  domain: string;
  subject: string;
  analysis_timestamp: string;
  prompt_version: string;
  model_name: string;
  cached: boolean;
  insight: DomainInsightModel;
  source_citations: TrustedSourceCitation[];
  disclaimer: string;
  usage: Record<string, unknown>;
}

export interface ResearchChatResponse {
  conversation_id: string;
  message_id: string;
  model_name: string;
  factual_grounding: string;
  analysis_response: string;
  uncertainty_note: string;
  follow_up_questions: string[];
  source_citations: TrustedSourceCitation[];
  disclaimer: string;
  usage: Record<string, unknown>;
}

export interface AiUsageSummary {
  model: string;
  total_calls: number;
  total_tokens: number;
  today_tokens: number;
  daily_quota_tokens: number;
  remaining_daily_tokens: number;
  rate_limit_per_minute: number;
  estimated_cost_usd: number;
}

export function useGenerateAiStockAnalysis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { symbol: string; exchange?: string; period?: string }) => {
      const res = await apiPost<ApiEnvelope<StockIntelligenceResponse>>('/ai/stock-analysis', {
        symbol: input.symbol,
        exchange: input.exchange ?? 'NSE',
        period: input.period ?? '3M',
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai-usage'] });
    },
  });
}

export type DomainAiEndpoint =
  | 'news-impact'
  | 'political'
  | 'geopolitical'
  | 'climate'
  | 'portfolio'
  | 'market'
  | 'scenario';

export function useGenerateDomainAiInsight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      endpoint: DomainAiEndpoint;
      payload: Record<string, unknown>;
    }) => {
      const res = await apiPost<ApiEnvelope<DomainInsightResponse>>(
        `/ai/${input.endpoint}`,
        input.payload
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai-usage'] });
    },
  });
}

export function useAiResearchChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      question: string;
      symbol?: string;
      exchange?: string;
      conversation_id?: string | null;
    }) => {
      const res = await apiPost<ApiEnvelope<ResearchChatResponse>>('/ai/chat', {
        question: input.question,
        symbol: input.symbol ?? null,
        exchange: input.exchange ?? 'NSE',
        conversation_id: input.conversation_id ?? null,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai-usage'] });
    },
  });
}

export function useAiUsage() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['ai-usage'],
    queryFn: async () => {
      const res = await apiGet<ApiEnvelope<AiUsageSummary>>('/ai/usage');
      return res.data;
    },
    enabled: isAuthenticated,
    retry: false,
  });
}

// ============================================================================
// Genuine Provider Market Data, Historical Fluctuations & Reports Hooks
// ============================================================================

export interface MarketQuoteItem {
  symbol: string;
  display_name: string;
  name?: string;
  sector?: string;
  exchange: string;
  region: string;
  currency: string;
  price: number | null;
  previous_close: number | null;
  change: number | null;
  change_percent: number | null;
  timestamp: string;
  source: string;
  classification: string;
  market_status: string;
  timezone: string;
  sparkline: number[];
  available: boolean;
  status_message?: string | null;
}

export interface DashboardMarketSummaryResponse {
  benchmarks: MarketQuoteItem[];
  movers: MarketQuoteItem[];
  benchmark_series: { label: string; nifty: number; sp500: number | null }[];
  chart_period: string;
  freshness: Record<string, unknown>;
}

export function useDashboardMarketSummary(period = '6M') {
  return useQuery({
    queryKey: ['dashboard-market-summary', period],
    queryFn: async () => {
      const res = await apiGet<ApiEnvelope<DashboardMarketSummaryResponse>>(
        `/market/dashboard-summary?period=${encodeURIComponent(period)}`
      );
      return res.data;
    },
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useMarketOverview(region = 'ALL') {
  return useQuery({
    queryKey: ['market-overview', region],
    queryFn: async () => {
      const res = await apiGet<
        ApiEnvelope<{
          indices: MarketQuoteItem[];
          available_count: number;
          total: number;
          freshness: Record<string, unknown>;
        }>
      >(`/market/overview?region=${encodeURIComponent(region)}`);
      return res.data;
    },
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export interface HorizonPerformanceEntry {
  available: boolean;
  start_date?: string;
  end_date?: string;
  start_price?: number;
  end_price?: number;
  absolute_change?: number;
  percentage_change?: number;
  reason?: string;
}

export interface MarketHistoryResponse {
  available: boolean;
  symbol: string;
  display_name?: string;
  exchange: string;
  currency?: string;
  timezone?: string;
  period: string;
  interval?: string;
  source?: string;
  classification?: string;
  is_delayed?: boolean;
  last_updated_at?: string;
  status_message?: string;
  error_detail?: string;
  bars: { timestamp: string; open: number; high: number; low: number; close: number; volume: number }[];
  fluctuations: {
    open_price: number;
    period_open_price: number;
    latest_price: number;
    previous_close: number;
    highest_price: number;
    lowest_price: number;
    absolute_change: number;
    percentage_change: number;
    session_change: number;
    session_change_percent: number;
    average_price: number;
    total_volume: number;
    latest_volume: number;
    volatility_percent: number;
    bar_count: number;
  } | null;
  performance_summary: Record<string, HorizonPerformanceEntry>;
  warnings?: string[];
}

export function useMarketHistory(symbol: string, exchange = 'NSE', period = '3M') {
  return useQuery({
    queryKey: ['market-history', symbol.toUpperCase(), exchange.toUpperCase(), period.toUpperCase()],
    queryFn: async () => {
      const res = await apiGet<ApiEnvelope<MarketHistoryResponse>>(
        `/market/history?symbol=${encodeURIComponent(symbol)}&exchange=${encodeURIComponent(exchange)}&period=${encodeURIComponent(period)}`
      );
      return res.data;
    },
    enabled: Boolean(symbol.trim()),
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export interface GeneratedReportResponse {
  title: string;
  report_type: string;
  subject_symbol: string;
  exchange: string;
  analysis_period: string;
  generated_at: string;
  ai_generated: boolean;
  ai_status: 'succeeded' | 'unavailable' | 'disabled';
  ai_error?: { code: string; message: string; retryable: boolean; status_code: number } | null;
  executive_summary: string;
  quantitative_metrics: StockBackendAnalytics;
  ai_analysis?: StockIntelligenceResponse | null;
}

export function useGenerateRiskReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title?: string;
      report_type: string;
      subject_symbol: string;
      exchange: string;
      analysis_period: string;
      include_ai?: boolean;
    }) => {
      const res = await apiPost<ApiEnvelope<GeneratedReportResponse>>('/reports/generate', payload);
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['risk-reports'] });
    },
  });
}
