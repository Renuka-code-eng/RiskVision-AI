import * as React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Badge,
  Card,
  DataTable,
  FilterBar,
  PageHeader,
  RiskBadge,
  SectionHeader,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { SECTOR_PERFORMANCE_DATA } from '@/data/mockMarketData';
import { formatSignedPercent } from '@/utils/format';

export function SectorAnalysisPage() {
  const [filter, setFilter] = React.useState('all');

  const rows = React.useMemo(() => {
    if (filter === 'low') return SECTOR_PERFORMANCE_DATA.filter((s) => s.level === 'low');
    if (filter === 'elevated')
      return SECTOR_PERFORMANCE_DATA.filter((s) => s.level === 'moderate' || s.level === 'elevated');
    return SECTOR_PERFORMANCE_DATA;
  }, [filter]);

  const columns: DataTableColumn<(typeof SECTOR_PERFORMANCE_DATA)[number]>[] = [
    { key: 'sector', header: 'Industry Sector', sortable: true, sortValue: (r) => r.sector, render: (r) => <span className="font-semibold text-[#172033]">{r.sector}</span> },
    {
      key: 'return',
      header: 'Period Return',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.returnPct,
      render: (r) => (
        <Badge variant={r.returnPct >= 0 ? 'positive' : 'negative'}>
          {formatSignedPercent(r.returnPct)}
        </Badge>
      ),
    },
    { key: 'vol', header: 'Volatility', align: 'right', sortable: true, sortValue: (r) => r.volatility, render: (r) => <span className="rv-tabular">{r.volatility}%</span> },
    { key: 'score', header: 'Risk Score', align: 'right', sortable: true, sortValue: (r) => r.riskScore, render: (r) => <span className="rv-tabular font-semibold">{r.riskScore}/100</span> },
    { key: 'level', header: 'Risk Profile', align: 'right', render: (r) => <RiskBadge level={r.level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sector Analysis"
        description="Industry-level return dispersion, realized volatility, and relative risk classification."
        badge={<Badge variant="warning">Sample Sector Preview</Badge>}
      />

      <FilterBar>
        <Tabs
          activeId={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All Sectors', count: SECTOR_PERFORMANCE_DATA.length },
            { id: 'low', label: 'Low Risk' },
            { id: 'elevated', label: 'Moderate / Elevated' },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader title="Sector Return Dispersion" subtitle="Trailing performance (%)" />
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis type="category" dataKey="sector" width={120} tick={{ fontSize: 11, fill: '#172033' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                <Bar dataKey="returnPct" name="Return %" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader title="Sector Risk & Volatility Matrix" subtitle="Click headers to sort" />
          <DataTable columns={columns} data={rows} rowKey={(r) => r.sector} />
        </Card>
      </div>
    </div>
  );
}
