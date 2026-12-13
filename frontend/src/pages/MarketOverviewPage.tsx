import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataFreshnessBanner,
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  SearchInput,
  SectionHeader,
  SelectDropdown,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { LightweightPriceChart } from '@/components/charts';
import {
  useMacroIndicatorsFeed,
  useMarketHistory,
  useMarketOverview,
} from '@/hooks/useRiskVisionApi';
import { formatSignedPercent } from '@/utils/format';

const PERIOD_OPTIONS = [
  { id: '1D', label: '1D' },
  { id: '5D', label: '5D' },
  { id: '1M', label: '1M' },
  { id: '3M', label: '3M' },
  { id: '6M', label: '6M' },
  { id: '1Y', label: '1Y' },
  { id: '3Y', label: '3Y' },
  { id: '5Y', label: '5Y' },
  { id: 'ALL', label: 'All' },
];

const INSTRUMENT_OPTIONS = [
  { label: 'NIFTY 50 (NSE)', value: 'NIFTY50|NSE' },
  { label: 'SENSEX (BSE)', value: 'SENSEX|BSE' },
  { label: 'BANK NIFTY (NSE)', value: 'BANKNIFTY|NSE' },
  { label: 'S&P 500 (US)', value: 'SP500|SNP' },
  { label: 'NASDAQ (US)', value: 'NASDAQ|NASDAQ' },
  { label: 'Infosys (INFY.NSE)', value: 'INFY|NSE' },
  { label: 'Reliance (RELIANCE.NSE)', value: 'RELIANCE|NSE' },
  { label: 'HDFC Bank (HDFCBANK.NSE)', value: 'HDFCBANK|NSE' },
  { label: 'NVIDIA (NVDA.NASDAQ)', value: 'NVDA|NASDAQ' },
];

interface MacroRow {
  indicator_code: string;
  name: string;
  country: string;
  category: string;
  value: number;
  unit: string;
  observation_date: string;
}

const HORIZON_ORDER = ['1D', '1W', '1M', 'YTD', '1Y', '3Y', '5Y'];

export function MarketOverviewPage() {
  const [regionTab, setRegionTab] = React.useState('ALL');
  const [search, setSearch] = React.useState('');
  const [selectedInstrument, setSelectedInstrument] = React.useState('NIFTY50|NSE');
  const [period, setPeriod] = React.useState('3M');
  const [chartMode, setChartMode] = React.useState<'candlestick' | 'area'>('candlestick');

  const [symbol, exchange] = selectedInstrument.split('|');

  const {
    data: overviewResp,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useMarketOverview(regionTab);

  const {
    data: historyResp,
    isLoading: historyLoading,
    isError: historyError,
    refetch: refetchHistory,
  } = useMarketHistory(symbol, exchange, period);

  const {
    data: macroResp,
    isLoading: macroLoading,
    isError: macroError,
    refetch: refetchMacro,
  } = useMacroIndicatorsFeed();

  const filteredIndices = React.useMemo(() => {
    const items = overviewResp?.indices ?? [];
    const q = search.trim().toLowerCase();
    return items.filter(
      (idx) =>
        !q ||
        idx.symbol.toLowerCase().includes(q) ||
        idx.display_name.toLowerCase().includes(q)
    );
  }, [overviewResp?.indices, search]);

  const bars = historyResp?.bars ?? [];
  const fl = historyResp?.fluctuations;
  const chartBars = React.useMemo(
    () =>
      bars.map((b) => ({
        time: b.timestamp.slice(0, 10),
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
      })),
    [bars]
  );

  const volumeBars = React.useMemo(
    () =>
      bars.slice(-30).map((b) => ({
        date: b.timestamp.slice(5, 10),
        volume: b.volume,
      })),
    [bars]
  );

  const macroRows = (macroResp?.items ?? []) as MacroRow[];
  const macroColumns: DataTableColumn<MacroRow>[] = [
    { key: 'name', header: 'Macro Indicator', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-semibold text-[#172033]">{r.name}</span> },
    { key: 'country', header: 'Country', sortable: true, sortValue: (r) => r.country, render: (r) => <Badge variant="neutral">{r.country}</Badge> },
    { key: 'value', header: 'Value', align: 'right', render: (r) => <span className="rv-tabular font-semibold">{r.value}{r.unit}</span> },
    { key: 'date', header: 'Year / Date', align: 'right', render: (r) => <span className="rv-tabular text-xs text-[#64748B]">{r.observation_date}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market Overview & Historical Fluctuations"
        description="Real Indian and international benchmark indices, OHLCV historical intervals, fluctuation statistics, and multi-horizon returns."
        badge={
          <Badge variant={historyResp?.available ? 'cyan' : 'warning'}>
            {historyResp?.available
              ? `${historyResp.source} (${historyResp.is_delayed ? 'Delayed' : 'Live'})`
              : 'Live Market Data Unavailable'}
          </Badge>
        }
        actions={
          <Button
            size="sm"
            variant="outline"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => {
              void refetchOverview();
              void refetchHistory();
              void refetchMacro();
            }}
          >
            Refresh
          </Button>
        }
      />

      <DataFreshnessBanner freshness={overviewResp?.freshness} />

      <FilterBar>
        <Tabs
          activeId={regionTab}
          onChange={setRegionTab}
          items={[
            { id: 'ALL', label: 'All Regions' },
            { id: 'IN', label: 'India (NSE/BSE)' },
            { id: 'US', label: 'United States' },
          ]}
        />
        <div className="w-full sm:w-64 ml-auto">
          <SearchInput value={search} onChange={setSearch} placeholder="Filter indices..." />
        </div>
      </FilterBar>

      {overviewError ? (
        <ErrorState title="Live market data unavailable" onRetry={() => void refetchOverview()} />
      ) : overviewLoading ? (
        <LoadingState variant="cards" rows={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredIndices.map((idx) => (
            <MetricCard
              key={idx.symbol}
              title={`${idx.display_name} • ${idx.region}`}
              value={
                idx.available && idx.price != null
                  ? idx.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                  : 'Live market data unavailable'
              }
              delta={
                idx.available && idx.change_percent != null
                  ? `${idx.change != null && idx.change >= 0 ? '+' : ''}${idx.change?.toFixed(2) ?? ''} (${formatSignedPercent(idx.change_percent)})`
                  : undefined
              }
              deltaType={
                !idx.available || idx.change_percent == null
                  ? 'neutral'
                  : idx.change_percent >= 0
                    ? 'positive'
                    : 'negative'
              }
              subtitle={
                idx.available
                  ? `Prev: ${idx.previous_close?.toLocaleString('en-US', { minimumFractionDigits: 2 }) ?? '—'} • ${idx.market_status} • ${idx.classification}`
                  : `${idx.exchange} • Unavailable`
              }
              sparkline={idx.available ? idx.sparkline : undefined}
            />
          ))}
        </div>
      )}

      {/* Historical Period Selector, OHLCV Chart & Fluctuation Metrics */}
      <Card className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E5EAF1] pb-4">
          <SectionHeader
            title={`Historical Fluctuations — ${historyResp?.display_name || symbol}`}
            subtitle={
              historyResp?.available
                ? `${historyResp.bars.length} observations • Interval: ${historyResp.interval} • TZ: ${historyResp.timezone}`
                : 'Select an instrument and timeframe'
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <SelectDropdown
              ariaLabel="Instrument selector"
              size="sm"
              value={selectedInstrument}
              onChange={setSelectedInstrument}
              options={INSTRUMENT_OPTIONS}
            />
            <Tabs
              activeId={chartMode}
              onChange={(v) => setChartMode(v as 'candlestick' | 'area')}
              items={[
                { id: 'candlestick', label: 'Candles' },
                { id: 'area', label: 'Area' },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Historical Horizon:</span>
          <Tabs activeId={period} onChange={setPeriod} items={PERIOD_OPTIONS} />
        </div>

        {historyError ? (
          <ErrorState title="Live market data unavailable" onRetry={() => void refetchHistory()} />
        ) : historyLoading ? (
          <LoadingState variant="panel" />
        ) : !historyResp?.available ? (
          <EmptyState
            title="Live market data unavailable"
            description={historyResp?.error_detail || 'Provider could not supply OHLCV bars for this timeframe.'}
          />
        ) : (
          <>
            <LightweightPriceChart data={chartBars} mode={chartMode} height={310} />

            {fl && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <MetricCard title="Latest / Close" value={fl.latest_price.toLocaleString('en-US', { minimumFractionDigits: 2 })} subtitle={historyResp.currency} />
                <MetricCard title="Period Open" value={fl.period_open_price.toLocaleString('en-US', { minimumFractionDigits: 2 })} subtitle={`Session Open: ${fl.open_price.toFixed(2)}`} />
                <MetricCard
                  title={`Period Change (${period})`}
                  value={`${fl.absolute_change >= 0 ? '+' : ''}${fl.absolute_change.toFixed(2)}`}
                  delta={formatSignedPercent(fl.percentage_change)}
                  deltaType={fl.percentage_change >= 0 ? 'positive' : 'negative'}
                  subtitle={`Prev Close: ${fl.previous_close.toFixed(2)}`}
                />
                <MetricCard title="Period High / Low" value={`${fl.highest_price.toFixed(2)}`} subtitle={`Low: ${fl.lowest_price.toFixed(2)} • Avg: ${fl.average_price.toFixed(2)}`} />
                <MetricCard title="Volatility (Ann.)" value={`${fl.volatility_percent.toFixed(2)}%`} subtitle={`Vol: ${(fl.total_volume / 1_000_000).toFixed(2)}M`} />
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-6 space-y-3">
                <SectionHeader title="Time-Based Performance Summary" subtitle="Actual historical returns (no extrapolation)" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {HORIZON_ORDER.map((h) => {
                    const entry = historyResp.performance_summary?.[h];
                    const ok = Boolean(entry?.available && entry.percentage_change != null);
                    return (
                      <div key={h} className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                        <p className="text-[11px] font-semibold text-[#64748B]">{h}</p>
                        <p
                          className={`rv-tabular mt-1 text-sm font-bold ${
                            !ok
                              ? 'text-[#94A3B8]'
                              : (entry?.percentage_change ?? 0) >= 0
                                ? 'text-[#16A34A]'
                                : 'text-[#DC2626]'
                          }`}
                        >
                          {ok ? formatSignedPercent(entry!.percentage_change!) : 'Unavailable'}
                        </p>
                        <p className="text-[10px] text-[#64748B] mt-0.5 truncate">
                          {ok ? `${entry!.start_date} → ${entry!.end_date}` : entry?.reason || 'Not provided'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <SectionHeader title="Recent Trading Volume" subtitle="Observed provider session volume" />
                <div className="h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={volumeBars}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
                      <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                      <Bar dataKey="volume" name="Volume" fill="#0891B2" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </Card>

      <Card className="space-y-4">
        <SectionHeader
          title="Macroeconomic Indicators"
          subtitle="Retrieved from World Bank Open Data API (/api/v1/market/macro-feed)"
        />
        {macroError ? (
          <ErrorState title="Macro feed unavailable" onRetry={() => void refetchMacro()} />
        ) : macroLoading ? (
          <LoadingState variant="table" rows={4} />
        ) : macroRows.length === 0 ? (
          <EmptyState title="Live macro feed unavailable" description="Official World Bank indicator endpoints did not return records." />
        ) : (
          <DataTable columns={macroColumns} data={macroRows} rowKey={(r) => r.indicator_code} />
        )}
      </Card>
    </div>
  );
}
