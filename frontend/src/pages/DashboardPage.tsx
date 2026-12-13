import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, RefreshCw } from 'lucide-react';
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
  DataFreshnessBanner,
  DataTable,
  DateRangePicker,
  EmptyState,
  ErrorState,
  LoadingState,
  MetricCard,
  PageHeader,
  RiskBadge,
  RiskScoreIndicator,
  SectionHeader,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { AiInsightCard } from '@/components/ai';
import { useAppContext } from '@/contexts/AppContext';
import {
  useCountryRiskFeed,
  useDashboardMarketSummary,
  useGlobalEventsFeed,
  type MarketQuoteItem,
} from '@/hooks/useRiskVisionApi';
import { formatCurrency, formatSignedPercent } from '@/utils/format';
import type { CurrencyCode, DateRangeValue } from '@/types';

export function DashboardPage() {
  const { market, currency, addToast } = useAppContext();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ preset: '6M' });
  const [chartTab, setChartTab] = React.useState('nifty');
  const [moverTab, setMoverTab] = React.useState('all');
  const [resetConfirmOpen, setResetConfirmOpen] = React.useState(false);

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    isFetching: summaryFetching,
    refetch: refetchSummary,
  } = useDashboardMarketSummary(dateRange.preset);
  const { data: eventsResp, refetch: refetchEvents } = useGlobalEventsFeed();
  const { data: countryRiskResp } = useCountryRiskFeed();

  const benchmarks = summary?.benchmarks ?? [];
  const movers = summary?.movers ?? [];
  const chartData = summary?.benchmark_series ?? [];
  const liveEvents = (eventsResp?.items ?? []).slice(0, 4);
  const countryRows = countryRiskResp?.items ?? [];

  const avgCountryRisk = React.useMemo(() => {
    if (countryRows.length === 0) return null;
    const sum = countryRows.reduce((acc, r) => acc + r.composite_risk_score, 0);
    return Math.round(sum / countryRows.length);
  }, [countryRows]);

  const filteredMovers = React.useMemo(() => {
    if (moverTab === 'gainers') return movers.filter((m) => (m.change_percent ?? 0) >= 0 && m.available);
    if (moverTab === 'losers') return movers.filter((m) => (m.change_percent ?? 0) < 0 && m.available);
    return movers;
  }, [movers, moverTab]);

  const moverColumns: DataTableColumn<MarketQuoteItem>[] = [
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
          <p className="text-[11px] text-[#64748B] truncate max-w-[150px]">
            {row.name || row.display_name}
          </p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.price ?? 0,
      render: (row) => (
        <span className="rv-tabular font-medium">
          {row.available && row.price != null
            ? formatCurrency(row.price, (row.currency as CurrencyCode) || 'INR')
            : 'Unavailable'}
        </span>
      ),
    },
    {
      key: 'change',
      header: 'Change',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.change_percent ?? 0,
      render: (row) =>
        row.available && row.change_percent != null ? (
          <Badge variant={row.change_percent >= 0 ? 'positive' : 'negative'}>
            {formatSignedPercent(row.change_percent)}
          </Badge>
        ) : (
          <Badge variant="neutral">N/A</Badge>
        ),
    },
    {
      key: 'status',
      header: 'Session',
      align: 'right',
      render: (row) => (
        <span className="text-[11px] text-[#64748B]">{row.market_status || '—'}</span>
      ),
    },
  ];

  const handleRefresh = async () => {
    await Promise.all([refetchSummary(), refetchEvents()]);
    addToast({
      title: 'Market feeds refreshed',
      description: 'Requested latest quotes and global risk events from backend providers.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Intelligence Dashboard"
        description="Unified overview of Indian & international market benchmarks, historical index performance, equity movers, and live event intelligence."
        badge={
          <Badge variant={summary?.benchmarks?.some((b) => b.available) ? 'cyan' : 'warning'}>
            {summary?.benchmarks?.some((b) => b.available)
              ? 'Provider Data (Delayed / Exchange Feed)'
              : 'Live Market Data Unavailable'}
          </Badge>
        }
        meta={`Market Scope: ${market} • Display Currency: ${currency}`}
        actions={
          <Button
            variant="outline"
            size="sm"
            isLoading={summaryFetching}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void handleRefresh()}
          >
            Refresh
          </Button>
        }
      />

      <DataFreshnessBanner freshness={summary?.freshness} />

      {summaryError && (
        <ErrorState
          title="Live market data unavailable"
          message="Could not reach /api/v1/market/dashboard-summary. Ensure the FastAPI backend is running."
          onRetry={() => void refetchSummary()}
        />
      )}

      {/* Row 1: 6 Benchmark Market Summary Cards */}
      <section aria-label="Market summary benchmarks">
        {summaryLoading ? (
          <LoadingState variant="cards" rows={3} />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            {(benchmarks.length > 0
              ? benchmarks
              : [
                  { symbol: 'NIFTY50', display_name: 'NIFTY 50', exchange: 'NSE', available: false },
                  { symbol: 'SENSEX', display_name: 'SENSEX', exchange: 'BSE', available: false },
                  { symbol: 'BANKNIFTY', display_name: 'BANK NIFTY', exchange: 'NSE', available: false },
                  { symbol: 'SP500', display_name: 'S&P 500', exchange: 'SNP', available: false },
                  { symbol: 'NASDAQ', display_name: 'NASDAQ', exchange: 'NASDAQ', available: false },
                  { symbol: 'VIX', display_name: 'VIX', exchange: 'CBOE', available: false },
                ] as MarketQuoteItem[]
            ).map((item) => {
              const isOk = Boolean(item.available && item.price != null);
              const absStr =
                isOk && item.change != null
                  ? `${item.change >= 0 ? '+' : ''}${item.change.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '';
              const pctStr =
                isOk && item.change_percent != null ? formatSignedPercent(item.change_percent) : undefined;
              return (
                <MetricCard
                  key={item.symbol}
                  title={item.display_name || item.symbol}
                  value={
                    isOk
                      ? item.price!.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : 'Live market data unavailable'
                  }
                  delta={isOk && pctStr ? `${absStr} (${pctStr})` : undefined}
                  deltaType={
                    !isOk || item.change_percent == null
                      ? 'neutral'
                      : item.change_percent >= 0
                        ? 'positive'
                        : 'negative'
                  }
                  subtitle={
                    isOk
                      ? `Prev: ${item.previous_close?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '—'} • ${item.market_status} • ${item.classification === 'real-time' ? 'Real-Time' : 'Delayed'} • ${item.source} (${new Date(item.timestamp).toLocaleDateString()})`
                      : `${item.exchange} • Provider unavailable`
                  }
                  sparkline={isOk ? item.sparkline : undefined}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Row 2: Global Market Performance Chart */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#E5EAF1]">
          <SectionHeader
            title="Global Market Performance"
            subtitle={`Genuine provider series across ${dateRange.preset} window`}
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
          {chartData.length > 0 ? (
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
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} width={64} />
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
          ) : (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                title="Live market data unavailable"
                description="Historical benchmark bars could not be loaded for the selected timeframe."
              />
            </div>
          )}
        </div>
      </Card>

      {/* Row 3: Event-Derived Risk Index + Tracked Index Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <SectionHeader
            title="Event-Derived Global Risk Posture"
            subtitle="Computed from live geopolitical, political & climate feeds"
            action={<Activity className="h-4 w-4 text-[#0891B2]" />}
          />
          {avgCountryRisk != null ? (
            <div className="flex justify-center py-2">
              <RiskScoreIndicator score={avgCountryRisk} label="Active Country Avg" size="lg" />
            </div>
          ) : (
            <EmptyState
              title="No event-derived score"
              description="Waiting for verified country event feed."
            />
          )}
          <div className="space-y-2 border-t border-[#E5EAF1] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Countries With Active Events</span>
              <span className="font-semibold text-[#172033]">{countryRows.length}</span>
            </div>
            <Link
              to="/risk/geopolitical"
              className="mt-1 inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
            >
              Open Interactive Risk Map <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionHeader
              title="Tracked Equity Quotes"
              subtitle="Click any security to inspect live OHLCV & quantitative risk"
            />
            <Tabs
              activeId={moverTab}
              onChange={setMoverTab}
              items={[
                { id: 'all', label: 'All' },
                { id: 'gainers', label: 'Positive' },
                { id: 'losers', label: 'Negative' },
              ]}
            />
          </div>
          {filteredMovers.length > 0 ? (
            <DataTable
              columns={moverColumns}
              data={filteredMovers}
              rowKey={(row) => row.symbol}
              pageSize={6}
              onRowClick={(row) => navigate(`/stocks?symbol=${row.symbol}&exchange=${row.exchange}`)}
            />
          ) : (
            <EmptyState
              title="Live market data unavailable"
              description="No verified equity quotes returned for this filter."
            />
          )}
        </Card>
      </div>

      {/* Row 4: Recent Risk Events & Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <SectionHeader
            title="Recent Verified Risk Events"
            subtitle="Live news & hazard feed (NASA EONET, USGS, BBC RSS)"
            action={
              <Link to="/news" className="text-xs font-semibold text-[#2563EB] hover:underline">
                View all events
              </Link>
            }
          />
          {liveEvents.length > 0 ? (
            <div className="space-y-3">
              {liveEvents.map((evt) => (
                <Link
                  key={`${evt.title}-${evt.event_timestamp}`}
                  to={
                    evt.event_type === 'climate'
                      ? '/risk/climate'
                      : evt.event_type === 'political'
                        ? '/risk/political'
                        : '/risk/geopolitical'
                  }
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3.5 hover:border-[#CBD5E1] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[#172033] truncate">{evt.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {evt.country} • {evt.source_name} • {new Date(evt.event_timestamp).toLocaleDateString()}
                    </p>
                  </div>
                  <RiskBadge level={evt.severity} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No recent events loaded" description="External news/hazard providers returned no active records." />
          )}
        </Card>

        <AiInsightCard
          variant="hero"
          badgeLabel="OpenAI Synthesis Layer"
          title="AI Intelligence Workspace"
          subtitle="Evidence-grounded stock & cross-domain research"
          summary="RiskVision AI separates deterministic quantitative calculations and live provider feeds from OpenAI narrative generation. When OpenAI billing quota is available, inspect full stock intelligence or cross-domain briefings directly from the navigation bar."
          facts={
            benchmarks
              .filter((b) => b.available && b.price != null)
              .slice(0, 4)
              .map(
                (b) =>
                  `${b.display_name}: ${b.price?.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${formatSignedPercent(b.change_percent ?? 0)})`
              )
          }
          uncertaintyNote="Market benchmarks and quotes reflect backend provider feeds (delayed or exchange-session depending on source) and never fabricated values."
        />
      </div>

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
