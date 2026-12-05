import * as React from 'react';
import {
  Badge,
  Card,
  DataTable,
  FilterBar,
  MetricCard,
  PageHeader,
  RiskBadge,
  SearchInput,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import type { RiskLevel } from '@/types';

interface GovernanceFlag {
  company: string;
  symbol: string;
  category: 'Governance' | 'Operational' | 'Regulatory' | 'Supply Chain';
  summary: string;
  verificationStatus: 'Verified Filing' | 'Reported' | 'Disclosed';
  source: string;
  severity: RiskLevel;
}

const COMPANY_FLAGS: GovernanceFlag[] = [
  {
    company: 'Reliance Industries',
    symbol: 'RELIANCE',
    category: 'Operational',
    summary: 'O2C refining margins sensitive to regional crude sourcing and maritime freight costs.',
    verificationStatus: 'Disclosed',
    source: 'Quarterly Investor Presentation',
    severity: 'moderate',
  },
  {
    company: 'Tata Motors',
    symbol: 'TATAMOTORS',
    category: 'Supply Chain',
    summary: 'JLR European & UK EV transition capex and cross-border component lead times.',
    verificationStatus: 'Reported',
    source: 'Annual Report Risk Factors',
    severity: 'elevated',
  },
  {
    company: 'NVIDIA Corp',
    symbol: 'NVDA',
    category: 'Regulatory',
    summary: 'Advanced accelerator export licensing restrictions on select geographies.',
    verificationStatus: 'Verified Filing',
    source: 'SEC Form 10-K Risk Disclosures',
    severity: 'high',
  },
  {
    company: 'Infosys Ltd',
    symbol: 'INFY',
    category: 'Governance',
    summary: 'Board audit committee & independent director oversight structure rated stable.',
    verificationStatus: 'Verified Filing',
    source: 'NSE Corporate Governance Report',
    severity: 'low',
  },
];

export function CompanyRiskPage() {
  const [search, setSearch] = React.useState('');
  const filtered = COMPANY_FLAGS.filter(
    (f) =>
      f.company.toLowerCase().includes(search.toLowerCase()) ||
      f.symbol.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase())
  );

  const columns: DataTableColumn<GovernanceFlag>[] = [
    {
      key: 'company',
      header: 'Company',
      sortable: true,
      sortValue: (r) => r.company,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172033]">{r.company}</p>
          <p className="text-[11px] text-[#64748B]">{r.symbol}</p>
        </div>
      ),
    },
    { key: 'cat', header: 'Risk Domain', render: (r) => <Badge variant="primary">{r.category}</Badge> },
    { key: 'summary', header: 'Risk Factor & Attribution', render: (r) => <p className="text-xs text-[#475569] max-w-md">{r.summary}</p> },
    {
      key: 'status',
      header: 'Evidence Status',
      render: (r) => (
        <div>
          <Badge variant="cyan">{r.verificationStatus}</Badge>
          <p className="text-[10px] text-[#94A3B8] mt-1">{r.source}</p>
        </div>
      ),
    },
    { key: 'severity', header: 'Severity', align: 'right', render: (r) => <RiskBadge level={r.severity} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company & Operational Risk"
        description="Corporate governance, audit signals, operational disruptions, and source-attributed risk disclosures."
        badge={<Badge variant="warning">Sample Corporate Risk • Phase 5</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Governance Quality" value="84 / 100" deltaType="positive" subtitle="Board & Audit Oversight" />
        <MetricCard title="Active Operational Flags" value="2 Tracked" subtitle="Supply & Margin Watch" />
        <MetricCard title="Source Attribution" value="100%" deltaType="positive" subtitle="Every claim source-linked" />
        <MetricCard title="Unverified Allegations" value="0" subtitle="Tagged by evidence status" />
      </div>

      <FilterBar>
        <div className="w-full sm:w-80">
          <SearchInput value={search} onChange={setSearch} placeholder="Search company, symbol, or risk domain..." />
        </div>
      </FilterBar>

      <Card className="space-y-4">
        <SectionHeader
          title="Corporate Risk Register"
          subtitle="All operational and governance items retain verification status and primary source"
        />
        <DataTable columns={columns} data={filtered} rowKey={(r) => `${r.symbol}-${r.category}`} />
      </Card>
    </div>
  );
}
