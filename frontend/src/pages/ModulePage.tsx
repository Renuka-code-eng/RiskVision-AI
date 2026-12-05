import { ModuleFoundationView } from '@/components/dashboard/ModuleFoundationView';
import { NAVIGATION_GROUPS } from '@/constants/navigation';
import type { RiskLevel } from '@/types';

interface ModuleMetadataSpec {
  capabilities: string[];
  plannedMetrics: { label: string; target: string; level?: RiskLevel }[];
  dataDependencies: string[];
}

const MODULE_SPECS: Record<string, ModuleMetadataSpec> = {
  'market-overview': {
    capabilities: [
      'Real-time & delayed NSE, BSE, NYSE, NASDAQ index monitoring',
      'Market breadth, advance/decline ratio, and volatility regime tracking',
      'Macro rate, inflation, and currency cross-rate indicators',
      'Interactive TradingView Lightweight & Recharts index comparison',
    ],
    plannedMetrics: [
      { label: 'Market Breadth', target: 'Advance / Decline Ratio', level: 'low' },
      { label: 'Implied Volatility', target: 'India VIX & CBOE VIX', level: 'moderate' },
      { label: 'FX Sensitivity', target: 'USD/INR & DXY Index', level: 'moderate' },
    ],
    dataDependencies: ['Market Data Provider (Phase 3)', 'Macro Indicators API', 'FastAPI /api/v1/markets'],
  },
  'stock-analysis': {
    capabilities: [
      'Ticker & company search across Indian and global exchanges',
      'Historical OHLCV candlestick & area performance charts',
      'Valuation & balance-sheet fundamentals (P/E, P/B, ROE, Debt/Equity)',
      'Volatility, Beta, Sharpe Ratio & Stock Stability Classification',
    ],
    plannedMetrics: [
      { label: 'Historical Volatility', target: 'Annualized Std Dev (252d)', level: 'moderate' },
      { label: 'Market Sensitivity', target: 'Rolling 1Y Beta vs Benchmark', level: 'low' },
      { label: 'Max Drawdown', target: 'Peak-to-Trough Loss %', level: 'elevated' },
    ],
    dataDependencies: ['Equity OHLCV Feed', 'Fundamentals API', 'SciPy/NumPy Engine (Phase 3)'],
  },
  'portfolio-risk': {
    capabilities: [
      'Holdings CRUD with purchase cost basis and live valuation',
      'Asset, sector, and geographic allocation breakdown',
      'Portfolio diversification score & correlation matrix',
      'Benchmark comparison and top risk-contributing positions',
    ],
    plannedMetrics: [
      { label: 'Portfolio VaR (95%)', target: 'Historical & Parametric VaR', level: 'elevated' },
      { label: 'Portfolio Beta', target: 'Weighted Benchmark Beta', level: 'moderate' },
      { label: 'Sharpe Ratio', target: 'Risk-Adjusted Return', level: 'low' },
    ],
    dataDependencies: ['Supabase Portfolio Tables (Phase 2)', 'Pandas Covariance Engine (Phase 4)'],
  },
  'sector-analysis': {
    capabilities: [
      'Cross-sector return dispersion and relative strength ranking',
      'Sector valuation multiples and earnings sensitivity',
      'Concentration & cyclical exposure mapping',
      'Macro & geopolitical sensitivity per industry group',
    ],
    plannedMetrics: [
      { label: 'Sector Dispersion', target: 'Cross-Sectional Spread', level: 'moderate' },
      { label: 'Sector Beta', target: 'Cyclical vs Defensive Tilt', level: 'low' },
      { label: 'Event Sensitivity', target: 'Policy & Tariff Exposure', level: 'elevated' },
    ],
    dataDependencies: ['Sector Index Series', 'Event-to-Sector Mapping (Phase 7)'],
  },
  'market-risk': {
    capabilities: [
      'Parametric, Historical, and Monte Carlo Value at Risk (VaR)',
      'Expected Shortfall (CVaR) tail-risk measurement',
      'Rolling realized volatility & drawdown distribution',
      'Confidence interval (95% / 99%) and horizon toggles',
    ],
    plannedMetrics: [
      { label: '99% Daily VaR', target: 'Tail Loss Threshold', level: 'high' },
      { label: 'Expected Shortfall', target: 'Conditional Tail Mean', level: 'high' },
      { label: 'Volatility Regime', target: 'EWMA & GARCH Proxy', level: 'moderate' },
    ],
    dataDependencies: ['NumPy/SciPy Quantitative Engine', 'Portfolio Return Matrix (Phase 4)'],
  },
  'credit-risk': {
    capabilities: [
      'Debt-to-Equity, Interest Coverage, and Net Debt/EBITDA screening',
      'Altman Z-Score & financial distress probability indicators',
      'Credit spread and refinancing wall tracking',
      'Counterparty and issuer concentration breakdown',
    ],
    plannedMetrics: [
      { label: 'Interest Coverage', target: 'EBIT / Interest Expense', level: 'low' },
      { label: 'Leverage Ratio', target: 'Total Debt / Equity', level: 'moderate' },
      { label: 'Distress Score', target: 'Composite Credit Health', level: 'elevated' },
    ],
    dataDependencies: ['Corporate Balance Sheet Feed', 'Credit Scoring Engine (Phase 4)'],
  },
  'liquidity-risk': {
    capabilities: [
      'Average Daily Trading Volume (ADTV) vs position size ratio',
      'Days-to-liquidate estimator under normal & stressed volumes',
      'Bid-ask spread & market impact cost approximation',
      'Cash ratio and short-term funding liquidity metrics',
    ],
    plannedMetrics: [
      { label: 'Days to Liquidate', target: 'Position / 20% ADTV', level: 'low' },
      { label: 'Current Ratio', target: 'Short-Term Coverage', level: 'low' },
      { label: 'Slippage Impact', target: 'Stressed Spread bps', level: 'moderate' },
    ],
    dataDependencies: ['Volume & Orderbook Proxies', 'Liquidity Engine (Phase 4)'],
  },
  'political-risk': {
    capabilities: [
      'Country-level regulatory, election, and fiscal policy monitoring',
      'Taxation, tariff, and subsidy shift impact mapping',
      'Source-attributed regulatory event timelines',
      'Exposed sector & company cross-referencing',
    ],
    plannedMetrics: [
      { label: 'Policy Uncertainty', target: 'Country Event Frequency', level: 'elevated' },
      { label: 'Regulatory Exposure', target: 'Affected Revenue Share', level: 'moderate' },
      { label: 'Source Confidence', target: 'Verified Citations', level: 'low' },
    ],
    dataDependencies: ['Global News & Policy Feeds', 'Event-to-Stock Mapper (Phase 5)'],
  },
  'climate-risk': {
    capabilities: [
      'Physical climate hazards (floods, heatwaves, cyclones, drought)',
      'Transition risks (carbon pricing, renewable mandates, compliance)',
      'Infrastructure, agriculture, insurance, and energy exposure',
      'Regional & asset-level climate vulnerability scoring',
    ],
    plannedMetrics: [
      { label: 'Physical Risk', target: 'Extreme Weather Exposure', level: 'elevated' },
      { label: 'Transition Risk', target: 'Carbon Policy Sensitivity', level: 'moderate' },
      { label: 'Supply Resilience', target: 'Facility Footprint Score', level: 'low' },
    ],
    dataDependencies: ['Climate & Disaster Feeds', 'Sector Exposure Matrix (Phase 5)'],
  },
  'geopolitical-risk': {
    capabilities: [
      'Global geopolitical risk heat map and corridor tracker',
      'International conflicts, sanctions, and trade route disruptions',
      'Commodity & energy shock propagation analysis',
      'Affected industries and multinational company exposure',
    ],
    plannedMetrics: [
      { label: 'Conflict Intensity', target: 'Regional Risk Index', level: 'high' },
      { label: 'Supply Chain Risk', target: 'Chokepoint Dependency', level: 'elevated' },
      { label: 'FX & Commodity Beta', target: 'Oil / Gold Sensitivity', level: 'moderate' },
    ],
    dataDependencies: ['Geopolitical Event Feed', 'World Choropleth & Plotly Geo (Phase 5)'],
  },
  'company-risk': {
    capabilities: [
      'Corporate governance, audit flags, and leadership changes',
      'Operational disruption and litigation/allegation tracking',
      'Strict source attribution & verification status labels',
      'Earnings quality and working-capital anomaly indicators',
    ],
    plannedMetrics: [
      { label: 'Governance Score', target: 'Board & Audit Signals', level: 'low' },
      { label: 'Operational Flags', target: 'Plant / Cyber / Supply', level: 'moderate' },
      { label: 'Allegation Status', target: 'Verified / Under Review', level: 'elevated' },
    ],
    dataDependencies: ['Corporate Filings & News', 'Governance Scorer (Phase 5)'],
  },
  'global-news': {
    capabilities: [
      'Categorized financial, macro, corporate, and global news stream',
      'Separation of news headline sentiment vs financial impact',
      'Direct links to original publishers and timestamps',
      'Company & portfolio tagging across active watchlists',
    ],
    plannedMetrics: [
      { label: 'Sentiment Polarity', target: 'Positive / Neutral / Negative', level: 'moderate' },
      { label: 'Impact Magnitude', target: 'Direct vs Indirect', level: 'elevated' },
      { label: 'Source Attribution', target: '100% Publisher Linked', level: 'low' },
    ],
    dataDependencies: ['News Ingestion Pipeline', 'NLP Categorizer (Phase 5)'],
  },
  'ai-risk-intelligence': {
    capabilities: [
      'Evidence-grounded stock & risk Q&A powered by OpenAI ChatGPT API',
      'Strict separation of verified facts vs AI analytical commentary',
      'Bullish / Base / Bearish conditional scenario summaries',
      'Inline source citations and uncertainty disclosures',
    ],
    plannedMetrics: [
      { label: 'Grounding Coverage', target: 'Retrieved Context Cited', level: 'low' },
      { label: 'Fact vs Opinion', target: 'Structured Output Schema', level: 'low' },
      { label: 'Usage Controls', target: 'Rate & Token Guardrails', level: 'moderate' },
    ],
    dataDependencies: ['OpenAI API Integration', 'RAG Retrieval Service (Phase 6)'],
  },
  'scenario-analysis': {
    capabilities: [
      'Configurable macro shock sliders (rates, inflation, oil, FX)',
      'Conditional bull, base, and bear portfolio projections',
      'Explicit assumption disclosure on every generated scenario',
      'Saved scenario comparison snapshots',
    ],
    plannedMetrics: [
      { label: 'Rate Shock (+100bps)', target: 'Duration & Equity Impact', level: 'elevated' },
      { label: 'FX Shock (±5%)', target: 'Export/Import Margin', level: 'moderate' },
      { label: 'Scenario Delta', target: 'Net Portfolio Return %', level: 'moderate' },
    ],
    dataDependencies: ['Factor Sensitivity Engine', 'Saved Scenarios DB (Phase 7)'],
  },
  'stress-testing': {
    capabilities: [
      'Historical crisis replays (2008 GFC, 2020 COVID Shock, 2022 Rate Cycle)',
      'Custom tail-event shock testing on active portfolios',
      'Worst-case drawdown and recovery horizon estimation',
      'Risk contribution attribution by holding and sector',
    ],
    plannedMetrics: [
      { label: '2008 GFC Replay', target: 'Estimated Portfolio Loss', level: 'critical' },
      { label: '2020 Liquidity Shock', target: 'Peak Drawdown %', level: 'high' },
      { label: 'Capital Buffer', target: 'Post-Shock Resilience', level: 'elevated' },
    ],
    dataDependencies: ['Historical Shock Library', 'SciPy Stress Engine (Phase 7)'],
  },
  'risk-reports': {
    capabilities: [
      'One-click stock and portfolio risk research report generation',
      'Structured executive summary, quantitative metrics, and event log',
      'Timestamped and source-linked export (PDF / Markdown / JSON)',
      'Saved report archive per user workspace',
    ],
    plannedMetrics: [
      { label: 'Report Templates', target: 'Equity & Portfolio Dossiers', level: 'low' },
      { label: 'Audit Metadata', target: 'Timestamp + Data Sources', level: 'low' },
      { label: 'Export Formats', target: 'PDF / CSV / Print View', level: 'low' },
    ],
    dataDependencies: ['Report Builder Service', 'Supabase Storage (Phase 8)'],
  },
  watchlist: {
    capabilities: [
      'Custom watchlists for Indian and international equities',
      'At-a-glance price, volatility, and composite risk badges',
      'Analyst notes and custom threshold alerts per ticker',
      'Quick navigation into Stock Analysis and AI Intelligence',
    ],
    plannedMetrics: [
      { label: 'Tracked Equities', target: 'User-Defined Symbols', level: 'low' },
      { label: 'Risk Drift', target: '7-Day Score Delta', level: 'moderate' },
      { label: 'Alert Coverage', target: 'Threshold Rules Active', level: 'low' },
    ],
    dataDependencies: ['Supabase Watchlists Table (Phase 2)', 'Phase 8 UI'],
  },
  alerts: {
    capabilities: [
      'Price, volatility, VaR, and global event alert rules',
      'Severity triage (Critical, Elevated, Informational)',
      'Notification history and acknowledgment workflow',
      'In-app toast & header bell integration',
    ],
    plannedMetrics: [
      { label: 'Active Rules', target: 'Threshold & Event Triggers', level: 'low' },
      { label: 'Unread Alerts', target: 'Real-Time Inbox', level: 'moderate' },
      { label: 'Response SLA', target: 'Instant UI Notification', level: 'low' },
    ],
    dataDependencies: ['Alert Evaluation Worker', 'Supabase Alerts Table (Phase 8)'],
  },
  settings: {
    capabilities: [
      'Default market region (India / US / Global) and display currency (INR / USD)',
      'Profile management and Supabase session preferences (Phase 2)',
      'Documented risk calculation methodology & disclaimer disclosures',
      'API health and data source transparency panel',
    ],
    plannedMetrics: [
      { label: 'Theme Mode', target: 'Institutional Light Theme', level: 'low' },
      { label: 'Auth Provider', target: 'Supabase Auth (Phase 2)', level: 'low' },
      { label: 'Data Policy', target: 'Timestamped & Sourced', level: 'low' },
    ],
    dataDependencies: ['User Profile Settings (Phase 2)', 'AppContext Preferences'],
  },
};

export function ModulePage({ moduleId }: { moduleId: string }) {
  let matchedGroupTitle = 'MODULE';
  let matchedItem = NAVIGATION_GROUPS[0].items[0];

  for (const group of NAVIGATION_GROUPS) {
    const found = group.items.find((item) => item.id === moduleId);
    if (found) {
      matchedGroupTitle = group.title;
      matchedItem = found;
      break;
    }
  }

  const spec = MODULE_SPECS[moduleId] ?? {
    capabilities: ['Modular React + FastAPI foundation ready for incremental rollout.'],
    plannedMetrics: [{ label: 'Module Status', target: 'Phase 1 Foundation', level: 'low' as RiskLevel }],
    dataDependencies: ['FastAPI /api/v1'],
  };

  return (
    <ModuleFoundationView
      module={matchedItem}
      categoryTitle={matchedGroupTitle}
      capabilities={spec.capabilities}
      plannedMetrics={spec.plannedMetrics}
      dataDependencies={spec.dataDependencies}
    />
  );
}
