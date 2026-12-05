import * as React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  DataTable,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  SearchInput,
  SectionHeader,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { useMacroIndicatorsFeed } from '@/hooks/useRiskVisionApi';
import { formatSignedPercent } from '@/utils/format';

interface IndexRow {
  symbol: string;
  name: string;
  region: 'IN' | 'US' | 'EU';
  value: string;
  changePct: number;
  status: string;
  sparkline: number[];
}

const INDICES: IndexRow[] = [
  { symbol: 'NIFTY 50', name: 'NSE Nifty 50', region: 'IN', value: '24,682.40', changePct: 0.84, status: 'Open', sparkline: [24120, 24300, 24450, 24682] },
  { symbol: 'SENSEX', name: 'BSE Sensex 30', region: 'IN', value: '81,420.15', changePct: 0.76, status: 'Open', sparkline: [80100, 80650, 81020, 81420] },
  { symbol: 'BANK NIFTY', name: 'NSE Bank Index', region: 'IN', value: '52,890.10', changePct: 1.12, status: 'Open', sparkline: [51900, 52150, 52540, 52890] },
  { symbol: 'S&P 500', name: 'S&P 500 Composite', region: 'US', value: '6,042.80', changePct: 0.42, status: 'Pre-Market', sparkline: [5960, 5990, 6020, 6042] },
  { symbol: 'NASDAQ', name: 'NASDAQ Composite', region: 'US', value: '19,410.55', changePct: -0.18, status: 'Pre-Market', sparkline: [19510, 19480, 19430, 19410] },
  { symbol: 'STOXX 50', name: 'Euro Stoxx 50', region: 'EU', value: '4,985.30', changePct: 0.29, status: 'Open', sparkline: [4940, 4955, 4970, 4985] },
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

export function MarketOverviewPage() {
  const [regionTab, setRegionTab] = React.useState('ALL');
  const [search, setSearch] = React.useState('');

  const { data: macroResp, isLoading: macroLoading, isError: macroError, refetch } = useMacroIndicatorsFeed();

  const filteredIndices = React.useMemo(
    () =>
      INDICES.filter((idx) => {
        const matchesRegion = regionTab === 'ALL' || idx.region === regionTab;
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q || idx.symbol.toLowerCase().includes(q) || idx.name.toLowerCase().includes(q);
        return matchesRegion && matchesSearch;
      }),
    [regionTab, search]
  );

  const macroRows = (macroResp?.items ?? []) as MacroRow[];

  const macroColumns: DataTableColumn<MacroRow>[] = [
    { key: 'name', header: 'Macro Indicator', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-semibold text-[#172033]">{r.name}</span> },
    { key: 'country', header: 'Country', sortable: true, sortValue: (r) => r.country, render: (r) => <Badge variant="neutral">{r.country}</Badge> },
    { key: 'value', header: 'Value', align: 'right', render: (r) => <span className="rv-tabular font-semibold">{r.value}{r.unit}</span> },
    { key: 'date', header: 'Observation Date', align: 'right', render: (r) => <span className="rv-tabular text-xs text-[#64748B]">{r.observation_date}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market Overview"
        description="Indian and international equity benchmarks, market status, breadth, and backend macroeconomic indicators."
        badge={<Badge variant={macroResp ? 'positive' : 'warning'}>Backend Macro Feed Connected</Badge>}
      />

      <DataFreshnessBanner freshness={macroResp?.freshness as Record<string, unknown>} />

      <FilterBar>
        <Tabs
          activeId={regionTab}
          onChange={setRegionTab}
          items={[
            { id: 'ALL', label: 'All Regions', count: INDICES.length },
            { id: 'IN', label: 'India (NSE/BSE)' },
            { id: 'US', label: 'United States' },
            { id: 'EU', label: 'Europe' },
          ]}
        />
        <div className="w-full sm:w-64 ml-auto">
          <SearchInput value={search} onChange={setSearch} placeholder="Filter indices..." />
        </div>
      </FilterBar>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredIndices.map((idx) => (
          <MetricCard
            key={idx.symbol}
            title={`${idx.symbol} • ${idx.region}`}
            value={idx.value}
            delta={formatSignedPercent(idx.changePct)}
            deltaType={idx.changePct >= 0 ? 'positive' : 'negative'}
            subtitle={`${idx.name} (${idx.status})`}
            sparkline={idx.sparkline}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader
            title="Index Daily Return Dispersion"
            subtitle="Cross-region percentage change comparison"
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredIndices}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="symbol" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => `${v.toFixed(2)}%`}
                  contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }}
                />
                <Bar dataKey="changePct" name="Daily Return %" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader
            title="Macroeconomic & Policy Environment"
            subtitle="Retrieved from /api/v1/market/macro-feed"
          />
          {macroError ? (
            <ErrorState title="Macro feed unavailable" onRetry={() => void refetch()} />
          ) : macroLoading ? (
            <LoadingState variant="table" rows={4} />
          ) : (
            <DataTable
              columns={macroColumns}
              data={macroRows}
              rowKey={(r) => r.indicator_code}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
