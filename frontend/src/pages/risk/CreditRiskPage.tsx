import * as React from 'react';
import {
  Badge,
  Card,
  DataTable,
  FilterBar,
  MetricCard,
  PageHeader,
  RiskBadge,
  RiskScoreIndicator,
  SearchInput,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import type { RiskLevel } from '@/types';

interface CreditRow {
  company: string;
  symbol: string;
  debtToEquity: number;
  interestCoverage: number;
  netDebtEbitda: number;
  zScore: number;
  level: RiskLevel;
}

const CREDIT_ROWS: CreditRow[] = [
  { company: 'Tata Consultancy Services', symbol: 'TCS', debtToEquity: 0.08, interestCoverage: 64.2, netDebtEbitda: -0.4, zScore: 8.9, level: 'low' },
  { company: 'Infosys Limited', symbol: 'INFY', debtToEquity: 0.11, interestCoverage: 48.5, netDebtEbitda: -0.3, zScore: 7.4, level: 'low' },
  { company: 'Reliance Industries', symbol: 'RELIANCE', debtToEquity: 0.41, interestCoverage: 6.8, netDebtEbitda: 1.4, zScore: 3.6, level: 'moderate' },
  { company: 'Tata Motors Limited', symbol: 'TATAMOTORS', debtToEquity: 0.94, interestCoverage: 4.1, netDebtEbitda: 1.9, zScore: 2.5, level: 'elevated' },
];

export function CreditRiskPage() {
  const [search, setSearch] = React.useState('');
  const filtered = CREDIT_ROWS.filter(
    (r) =>
      r.company.toLowerCase().includes(search.toLowerCase()) ||
      r.symbol.toLowerCase().includes(search.toLowerCase())
  );

  const columns: DataTableColumn<CreditRow>[] = [
    { key: 'company', header: 'Issuer', sortable: true, sortValue: (r) => r.company, render: (r) => <span className="font-semibold text-[#172033]">{r.company} ({r.symbol})</span> },
    { key: 'de', header: 'Debt / Equity', align: 'right', sortable: true, sortValue: (r) => r.debtToEquity, render: (r) => <span className="rv-tabular">{r.debtToEquity.toFixed(2)}</span> },
    { key: 'ic', header: 'Interest Cov.', align: 'right', sortable: true, sortValue: (r) => r.interestCoverage, render: (r) => <span className="rv-tabular">{r.interestCoverage.toFixed(1)}x</span> },
    { key: 'nde', header: 'Net Debt/EBITDA', align: 'right', sortable: true, sortValue: (r) => r.netDebtEbitda, render: (r) => <span className="rv-tabular">{r.netDebtEbitda.toFixed(1)}x</span> },
    { key: 'z', header: 'Altman Z', align: 'right', sortable: true, sortValue: (r) => r.zScore, render: (r) => <span className="rv-tabular font-semibold">{r.zScore.toFixed(1)}</span> },
    { key: 'level', header: 'Credit Rating Tier', align: 'right', render: (r) => <RiskBadge level={r.level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Credit Risk"
        description="Corporate leverage, debt-service coverage ratios, Altman Z-Score screening, and counterparty solvency indicators."
        badge={<Badge variant="warning">Sample Credit Metrics</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Avg Debt / Equity" value="0.39x" deltaType="positive" subtitle="Tracked Universe" />
        <MetricCard title="Median Interest Coverage" value="27.6x" deltaType="positive" subtitle="EBIT / Interest" />
        <MetricCard title="Elevated Leverage Count" value="1 Issuer" deltaType="negative" subtitle="D/E > 0.8x" />
        <MetricCard title="Distress Watch" value="0 Critical" deltaType="positive" subtitle="Altman Z > 1.8" />
      </div>

      <FilterBar>
        <div className="w-full sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Filter issuer or symbol..." />
        </div>
      </FilterBar>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-4">
          <SectionHeader title="Corporate Solvency & Leverage Screening" subtitle="Balance-sheet credit resilience" />
          <DataTable columns={columns} data={filtered} rowKey={(r) => r.symbol} />
        </Card>
        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <SectionHeader title="Aggregate Credit Posture" subtitle="Portfolio counterparty health" />
          <div className="flex justify-center">
            <RiskScoreIndicator score={29} size="lg" label="Low Credit Risk" />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed border-t border-[#E5EAF1] pt-3">
            Evaluates debt maturity walls, interest coverage cushions, and cash-flow leverage to detect early balance-sheet stress.
          </p>
        </Card>
      </div>
    </div>
  );
}
