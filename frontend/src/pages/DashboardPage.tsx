import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  DataTable,
  DateRangePicker,
  MetricCard,
  Modal,
  PageHeader,
  ProgressBar,
  RiskBadge,
  RiskScoreIndicator,
  SectionHeader,
  Tabs,
  Tooltip,
  type DataTableColumn,
} from '@/components/common';
import { AiInsightCard } from '@/components/ai';
import { useAppContext } from '@/contexts/AppContext';
import { isSupabaseConfigured, SUPABASE_PROJECT_ID } from '@/api/supabase';
import { useBackendHealth } from '@/services/healthService';
import { SAMPLE_STOCKS, SECTOR_PERFORMANCE_DATA } from '@/data/mockMarketData';
import { formatCurrency, formatSignedPercent } from '@/utils/format';
import type { DateRangeValue, RiskLevel, StockProfile } from '@/types';

const MARKET_SUMMARY_CARDS = [
  {
    title: 'NIFTY 50',
    value: '24,682.40',
    delta: '+0.84%',
    deltaType: 'positive' as const,
    subtitle: 'NSE India',
    sparkline: [24120, 24280, 24210, 24410, 24530, 24610, 24682],
  },
  {
    title: 'SENSEX',
    value: '81,420.15',
    delta: '+0.76%',
    deltaType: 'positive' as const,
    subtitle: 'BSE India',
    sparkline: [80100, 80450, 80320, 80800, 81040, 81210, 81420],
  },
  {
    title: 'S&P 500',
    value: '6,042.80',
    delta: '+0.42%',
    deltaType: 'positive' as const,
    subtitle: 'US Large Cap',
    sparkline: [5960, 5985, 5970, 6005, 6018, 6030, 6042],
  },
  {
    title: 'NASDAQ',
    value: '19,410.55',
    delta: '-0.18%',
    deltaType: 'negative' as const,
    subtitle: 'US Tech',
    sparkline: [19510, 19480, 19495, 19440, 19460, 19425, 19410],
  },
  {
    title: 'USD / INR',
    value: '84.42',
    delta: '+0.09%',
    deltaType: 'neutral' as const,
    subtitle: 'FX Spot',
    sparkline: [84.28, 84.31, 84.35, 84.33, 84.39, 84.4, 84.42],
  },
  {
    title: 'INDIA VIX',
    value: '14.28',
    delta: '-3.12%',
    deltaType: 'positive' as const,
    subtitle: 'Volatility',
    sparkline: [15.4, 15.1, 14.9, 14.8, 14.6, 14.4, 14.28],
  },
];

const PERFORMANCE_SERIES: Record<
  DateRangeValue['preset'],
  { label: string; nifty: number; sp500: number }[]
> = {
  '1D': [
    { label: '09:30', nifty: 24510, sp500: 6012 },
    { label: '11:00', nifty: 24560, sp500: 6018 },
    { label: '12:30', nifty: 24540, sp500: 6025 },
    { label: '14:00', nifty: 24615, sp500: 6031 },
    { label: '15:30', nifty: 24682, sp500: 6042 },
  ],
  '1W': [
    { label: 'Mon', nifty: 24210, sp500: 5970 },
    { label: 'Tue', nifty: 24340, sp500: 5988 },
    { label: 'Wed', nifty: 24290, sp500: 5995 },
    { label: 'Thu', nifty: 24520, sp500: 6024 },
    { label: 'Fri', nifty: 24682, sp500: 6042 },
  ],
  '1M': [
    { label: 'W1', nifty: 23840, sp500: 5890 },
    { label: 'W2', nifty: 24060, sp500: 5940 },
    { label: 'W3', nifty: 24310, sp500: 5985 },
    { label: 'W4', nifty: 24682, sp500: 6042 },
  ],
  '3M': [
    { label: 'Sep', nifty: 23410, sp500: 5760 },
    { label: 'Oct', nifty: 23920, sp500: 5890 },
    { label: 'Nov', nifty: 24280, sp500: 5975 },
    { label: 'Dec', nifty: 24682, sp500: 6042 },
  ],
  '6M': [
    { label: 'Jul', nifty: 22950, sp500: 5580 },
    { label: 'Aug', nifty: 23240, sp500: 5640 },
    { label: 'Sep', nifty: 23410, sp500: 5760 },
    { label: 'Oct', nifty: 23920, sp500: 5890 },
    { label: 'Nov', nifty: 24280, sp500: 5975 },
    { label: 'Dec', nifty: 24682, sp500: 6042 },
  ],
  '1Y': [
    { label: 'Q1', nifty: 21850, sp500: 5120 },
    { label: 'Q2', nifty: 22910, sp500: 5460 },
    { label: 'Q3', nifty: 23680, sp500: 5790 },
    { label: 'Q4', nifty: 24682, sp500: 6042 },
  ],
  '5Y': [
    { label: '2022', nifty: 17850, sp500: 3840 },
    { label: '2023', nifty: 20420, sp500: 4680 },
    { label: '2024', nifty: 23100, sp500: 5590 },
    { label: '2025', nifty: 24010, sp500: 5840 },
    { label: '2026', nifty: 24682, sp500: 6042 },
  ],
  CUSTOM: [
    { label: 'Start', nifty: 24100, sp500: 5920 },
    { label: 'End', nifty: 24682, sp500: 6042 },
  ],
};

const RISK_EVENTS = [
  {
    title: 'Central Bank Rate Guidance Review',
    category: 'Political / Macro',
    impact: 'Banking & Rate-Sensitive Equities',
    level: 'elevated' as RiskLevel,
    path: '/risk/political',
  },
  {
    title: 'Red Sea Maritime Freight Disruption',
    category: 'Geopolitical',
    impact: 'Logistics, Energy & Export Margins',
    level: 'high' as RiskLevel,
    path: '/risk/geopolitical',
  },
  {
    title: 'Coastal Cyclone & Heat-Stress Pricing',
    category: 'Climate Risk',
    impact: 'Infrastructure, Agri & Insurance',
    level: 'moderate' as RiskLevel,
    path: '/risk/climate',
  },
];

export function DashboardPage() {
  const { market, currency, addToast } = useAppContext();
  const { data: health, isLoading: healthLoading, refetch } = useBackendHealth();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ preset: '6M' });
  const [chartTab, setChartTab] = React.useState('nifty');
  const [moverTab, setMoverTab] = React.useState('all');
  const [statusModalOpen, setStatusModalOpen] = React.useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = React.useState(false);

  const filteredMovers = React.useMemo(() => {
    if (moverTab === 'gainers') return SAMPLE_STOCKS.filter((s) => s.changePct >= 0);
    if (moverTab === 'losers') return SAMPLE_STOCKS.filter((s) => s.changePct < 0);
    return SAMPLE_STOCKS;
  }, [moverTab]);

  const moverColumns: DataTableColumn<StockProfile>[] = [
    {
      key: 'symbol',
      header: 'Security',
      sortable: true,
      sortValue: (r) => r.symbol,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#172033]">
            {row.symbol}.{row.exchange}
          </p>
          <p className="text-[11px] text-[#64748B] truncate max-w-[140px]">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.price,
      render: (row) => (
        <span className="rv-tabular font-medium">
          {formatCurrency(row.price, row.currency)}
        </span>
      ),
    },
    {
      key: 'change',
      header: '24h',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.changePct,
      render: (row) => (
        <Badge variant={row.changePct >= 0 ? 'positive' : 'negative'}>
          {formatSignedPercent(row.changePct)}
        </Badge>
      ),
    },
    {
      key: 'risk',
      header: 'Risk',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.riskScore,
      render: (row) => <RiskBadge level={row.riskLevel} />,
    },
  ];

  const chartData = PERFORMANCE_SERIES[dateRange.preset];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Intelligence Dashboard"
        description="Unified overview of global benchmark markets, composite risk posture, sector dispersion, and multi-dimensional risk signals."
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning">Sample Market Preview</Badge>
            <Tooltip content="FastAPI backend & Supabase health status">
              <span>
                <Badge variant={health ? 'positive' : healthLoading ? 'neutral' : 'warning'}>
                  <ShieldCheck className="h-3 w-3" />
                  {health
                    ? `API ${health.status}`
                    : healthLoading
                      ? 'Checking API...'
                      : 'UI Standalone'}
                </Badge>
              </span>
            </Tooltip>
          </div>
        }
        meta={`Market Scope: ${market} • Display Currency: ${currency} • Live market feeds activate in Phase 3 backend ingestion`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => {
                void refetch();
                addToast({
                  title: 'Dashboard refreshed',
                  description: 'Re-checked backend health and benchmark indicators.',
                  variant: 'success',
                });
              }}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<BrainCircuit className="h-3.5 w-3.5" />}
              onClick={() => setStatusModalOpen(true)}
            >
              System Status
            </Button>
          </>
        }
      />

      {/* Row 1: 6 Market Summary Cards */}
      <section aria-label="Market summary benchmarks">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {MARKET_SUMMARY_CARDS.map((item) => (
            <MetricCard
              key={item.title}
              title={item.title}
              value={item.value}
              delta={item.delta}
              deltaType={item.deltaType}
              subtitle={item.subtitle}
              sparkline={item.sparkline}
            />
          ))}
        </div>
      </section>

      {/* Row 2: Global Market Performance Chart */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#E5EAF1]">
          <SectionHeader
            title="Global Market Performance"
            subtitle="Benchmark trajectory across selected horizon"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              activeId={chartTab}
              onChange={setChartTab}
              items={[
                { id: 'nifty', label: 'NIFTY 50' },
                { id: 'sp500', label: 'S&P 500' },
              ]}
            />
            <DateRangePicker value={dateRange} onChange={setDateRange} />
          </div>
        </div>

        <div className="mt-4 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="rvChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} width={58} />
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E5EAF1',
                  borderRadius: '10px',
                  fontSize: '12px',
                  boxShadow: '0 6px 16px rgba(23, 32, 51, 0.08)',
                }}
              />
              <Area
                type="monotone"
                dataKey={chartTab === 'nifty' ? 'nifty' : 'sp500'}
                name={chartTab === 'nifty' ? 'NIFTY 50' : 'S&P 500'}
                stroke="#2563EB"
                strokeWidth={2.2}
                fill="url(#rvChartFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Row 3: Overall Market Risk + Sector Performance + Top Gainers & Losers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-3 flex flex-col justify-between gap-4">
          <SectionHeader
            title="Overall Market Risk"
            subtitle="Composite index posture"
            action={<Activity className="h-4 w-4 text-[#0891B2]" />}
          />
          <div className="flex justify-center py-2">
            <RiskScoreIndicator score={42} label="Composite Score" size="lg" />
          </div>
          <div className="space-y-2 border-t border-[#E5EAF1] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Volatility Regime</span>
              <span className="font-semibold text-[#16A34A]">Contained</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Macro Uncertainty</span>
              <span className="font-semibold text-[#D97706]">Moderate</span>
            </div>
            <Link
              to="/risk/market"
              className="mt-1 inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
            >
              Inspect Market Risk <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <SectionHeader
            title="Sector Performance"
            subtitle="Relative return & risk posture"
            action={
              <Button variant="ghost" size="sm" onClick={() => setResetConfirmOpen(true)}>
                Reset View
              </Button>
            }
          />
          <div className="space-y-3 pt-1">
            {SECTOR_PERFORMANCE_DATA.slice(0, 5).map((s) => (
              <ProgressBar
                key={s.sector}
                label={s.sector}
                value={Math.max(15, 100 - s.riskScore)}
                valueLabel={formatSignedPercent(s.returnPct)}
                tone={
                  s.returnPct >= 1.5
                    ? 'positive'
                    : s.returnPct >= 0
                      ? 'primary'
                      : 'negative'
                }
              />
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionHeader
              title="Top Gainers & Losers"
              subtitle="Click any security to open Stock Analysis"
            />
            <Tabs
              activeId={moverTab}
              onChange={setMoverTab}
              items={[
                { id: 'all', label: 'All' },
                { id: 'gainers', label: 'Gainers' },
                { id: 'losers', label: 'Losers' },
              ]}
            />
          </div>
          <DataTable
            columns={moverColumns}
            data={filteredMovers}
            rowKey={(row) => row.symbol}
            pageSize={4}
            onRowClick={(row) => navigate(`/stocks?symbol=${row.symbol}`)}
          />
        </Card>
      </div>

      {/* Row 4: Recent Risk Events & Watchlist Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <SectionHeader
            title="Recent Risk Events"
            subtitle="Multi-dimensional event feed"
            action={
              <Link to="/news" className="text-xs font-semibold text-[#2563EB] hover:underline">
                View all events
              </Link>
            }
          />
          <div className="space-y-3">
            {RISK_EVENTS.map((evt) => (
              <Link
                key={evt.title}
                to={evt.path}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3.5 hover:border-[#CBD5E1] transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#172033]">{evt.title}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {evt.category} • Impact: {evt.impact}
                  </p>
                </div>
                <RiskBadge level={evt.level} />
              </Link>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <SectionHeader
            title="Watchlist Preview"
            subtitle="Quick jump to monitored equities"
            action={
              <Link
                to="/watchlist"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Open Watchlist <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <DataTable
            columns={moverColumns.slice(0, 3)}
            data={SAMPLE_STOCKS.slice(0, 4)}
            rowKey={(row) => `wl-${row.symbol}`}
            onRowClick={(row) => navigate(`/stocks?symbol=${row.symbol}`)}
          />
        </Card>
      </div>

      {/* Row 5: AI Market Intelligence Summary */}
      <AiInsightCard
        variant="hero"
        title="AI Market Intelligence Brief"
        subtitle="Cross-asset synthesis of market volatility, macro policy, and geopolitical risk"
        summary="Global equities show constructive breadth led by Information Technology and large-cap Banking, while India VIX (14.28) signals contained near-term implied volatility. Key tail risks remain concentrated in Red Sea maritime freight inflation and semiconductor export licensing."
        facts={[
          'NIFTY 50 (+0.84%) & S&P 500 (+0.42%) trending above 20-day baseline',
          'India VIX declined -3.12% to 14.28 (low-to-moderate volatility regime)',
          'Maritime freight rates rose +14%, elevating Energy & Auto supply sensitivity',
          'Composite Market Risk Score sits at 42/100 (Moderate)',
        ]}
        uncertaintyNote="Preview synthesis displayed for Phase 3 UI layout. Live OpenAI RAG generation with verified citations activates in Phase 6."
      />

      <Modal
        open={statusModalOpen}
        onOpenChange={setStatusModalOpen}
        title="RiskVision AI — Platform Readiness"
        description="Current connection status across frontend, FastAPI backend, and Supabase."
        footer={
          <Button size="sm" onClick={() => setStatusModalOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="space-y-3 text-xs text-[#64748B] leading-relaxed">
          <p>
            <strong className="text-[#172033]">Backend API:</strong>{' '}
            {health
              ? `Connected to ${health.service} (${health.version}) — status: ${health.status}.`
              : 'Start uvicorn app.main:app in backend/ to verify live API status.'}
          </p>
          <p>
            <strong className="text-[#172033]">Supabase Project:</strong>{' '}
            {isSupabaseConfigured
              ? `Connected to ${SUPABASE_PROJECT_ID} (37 PostgreSQL tables with RLS enabled).`
              : 'Not configured in frontend/.env.'}
          </p>
        </div>
      </Modal>

      <ConfirmationDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset dashboard view?"
        description="Restores the 6M timeframe, NIFTY 50 chart, and default movers filter."
        confirmLabel="Reset View"
        onConfirm={() => {
          setDateRange({ preset: '6M' });
          setChartTab('nifty');
          setMoverTab('all');
          setResetConfirmOpen(false);
          addToast({ title: 'Dashboard view reset', variant: 'success' });
        }}
      />
    </div>
  );
}
