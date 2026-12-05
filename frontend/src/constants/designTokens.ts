/**
 * RiskVision AI — Institutional Light Theme Design Tokens
 */
export const DESIGN_TOKENS = {
  colors: {
    mainBg: '#F7F9FC',
    sidebarBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    primaryBlue: '#2563EB',
    secondaryBlue: '#3B82F6',
    cyan: '#0891B2',
    primaryText: '#172033',
    secondaryText: '#64748B',
    mutedText: '#94A3B8',
    border: '#E5EAF1',
    positive: '#16A34A',
    negative: '#DC2626',
    warning: '#D97706',
  },
  radii: {
    sm: '10px',
    md: '12px',
    lg: '14px',
  },
  layout: {
    sidebarExpandedWidth: 260,
    sidebarCollapsedWidth: 76,
    topbarHeight: 64,
  },
} as const;

export const MARKET_OPTIONS = [
  { label: 'India & Global', value: 'GLOBAL' },
  { label: 'India (NSE / BSE)', value: 'IN' },
  { label: 'United States (NYSE / NASDAQ)', value: 'US' },
] as const;

export const CURRENCY_OPTIONS = [
  { label: 'INR (₹)', value: 'INR' },
  { label: 'USD ($)', value: 'USD' },
] as const;
