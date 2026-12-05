import type { LucideIcon } from 'lucide-react';

export type MarketRegion = 'IN' | 'US' | 'GLOBAL';
export type CurrencyCode = 'INR' | 'USD';

export type RiskLevel = 'low' | 'moderate' | 'elevated' | 'high' | 'critical';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  phase: number;
  description: string;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface SelectOption {
  label: string;
  value: string;
  hint?: string;
}

export interface DateRangeValue {
  preset: '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y' | 'CUSTOM';
  from?: string;
  to?: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string | null;
  timestamp?: string;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaginatedResult<T> {
  success: boolean;
  items: T[];
  meta: PaginatedMeta;
}

export interface StockProfile {
  symbol: string;
  exchange: string;
  name: string;
  sector: string;
  country: string;
  currency: CurrencyCode;
  price: number;
  changeAbs: number;
  changePct: number;
  marketCap: string;
  peRatio: number;
  pbRatio: number;
  debtToEquity: number;
  roe: number;
  dividendYield: number;
  volatilityAnnualized: number;
  beta: number;
  sharpeRatio: number;
  maxDrawdownPct: number;
  stabilityClass: 'Stable' | 'Moderately Volatile' | 'High Beta';
  riskScore: number;
  riskLevel: RiskLevel;
  sparkline: number[];
  ohlcv: { time: string; open: number; high: number; low: number; close: number; volume: number }[];
  companyRisks: { title: string; severity: RiskLevel; status: string; summary: string }[];
}

export interface PortfolioRecord {
  id: string;
  user_id?: string;
  name: string;
  description?: string | null;
  base_currency: string;
  benchmark_symbol?: string | null;
  is_default: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HoldingRecord {
  id: string;
  portfolio_id: string;
  symbol: string;
  exchange: string;
  asset_name: string;
  sector?: string | null;
  quantity: number | string;
  average_buy_price: number | string;
  currency: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface WatchlistRecord {
  id: string;
  user_id?: string;
  name: string;
  description?: string | null;
  is_default: boolean;
  created_at?: string;
}

export interface WatchlistItemRecord {
  id: string;
  watchlist_id: string;
  symbol: string;
  exchange: string;
  target_price?: number | string | null;
  risk_threshold?: number | string | null;
  notes?: string | null;
  created_at?: string;
}

export interface ScenarioRecord {
  id: string;
  user_id?: string | null;
  portfolio_id?: string | null;
  name: string;
  description?: string | null;
  scenario_type: string;
  is_template?: boolean;
  interest_rate_shock_bps: number | string;
  inflation_shock_pct: number | string;
  equity_market_shock_pct: number | string;
  fx_shock_pct: number | string;
  commodity_shock_pct: number | string;
  created_at?: string;
}

export interface RiskReportRecord {
  id: string;
  user_id?: string;
  title: string;
  report_type: string;
  subject_symbol?: string | null;
  analysis_period: string;
  executive_summary?: string | null;
  status: string;
  created_at?: string;
}

export interface AlertRecord {
  id: string;
  user_id?: string;
  symbol?: string | null;
  title: string;
  alert_type: string;
  condition_operator: string;
  threshold_value?: number | string | null;
  severity: RiskLevel;
  is_active: boolean;
  created_at?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  category: 'market' | 'corporate' | 'macro' | 'political' | 'geopolitical' | 'climate' | 'regulatory';
  publisher: string;
  sourceUrl: string;
  country: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  impactLevel: RiskLevel;
  relatedSymbols: string[];
  publishedAt: string;
  aiImpactNote: string;
}
