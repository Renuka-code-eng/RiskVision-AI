import {
  Badge,
  Card,
  DataTable,
  MetricCard,
  PageHeader,
  ProgressBar,
  RiskBadge,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import type { RiskLevel } from '@/types';

interface LiquidityRow {
  symbol: string;
  adtv: string;
  daysToLiquidate: number;
  spreadBps: number;
  currentRatio: number;
  level: RiskLevel;
}

const LIQUIDITY_ROWS: LiquidityRow[] = [
  { symbol: 'RELIANCE.NSE', adtv: '₹1,420 Cr', daysToLiquidate: 0.2, spreadBps: 2.1, currentRatio: 1.24, level: 'low' },
  { symbol: 'HDFCBANK.NSE', adtv: '₹1,860 Cr', daysToLiquidate: 0.15, spreadBps: 1.8, currentRatio: 1.18, level: 'low' },
  { symbol: 'INFY.NSE', adtv: '₹940 Cr', daysToLiquidate: 0.3, spreadBps: 2.4, currentRatio: 2.31, level: 'low' },
  { symbol: 'TATAMOTORS.NSE', adtv: '₹720 Cr', daysToLiquidate: 0.6, spreadBps: 4.5, currentRatio: 0.98, level: 'moderate' },
];

export function LiquidityRiskPage() {
  const columns: DataTableColumn<LiquidityRow>[] = [
    { key: 'symbol', header: 'Security', sortable: true, sortValue: (r) => r.symbol, render: (r) => <span className="font-semibold text-[#172033]">{r.symbol}</span> },
    { key: 'adtv', header: 'Avg Daily Turnover', align: 'right', render: (r) => <span className="rv-tabular">{r.adtv}</span> },
    { key: 'dtl', header: 'Days to Liquidate', align: 'right', sortable: true, sortValue: (r) => r.daysToLiquidate, render: (r) => <span className="rv-tabular">{r.daysToLiquidate}d</span> },
    { key: 'spread', header: 'Est. Spread (bps)', align: 'right', sortable: true, sortValue: (r) => r.spreadBps, render: (r) => <span className="rv-tabular">{r.spreadBps} bps</span> },
    { key: 'cr', header: 'Current Ratio', align: 'right', sortable: true, sortValue: (r) => r.currentRatio, render: (r) => <span className="rv-tabular">{r.currentRatio}x</span> },
    { key: 'level', header: 'Liquidity Tier', align: 'right', render: (r) => <RiskBadge level={r.level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Liquidity Risk"
        description="Market depth, days-to-liquidate under normal and stressed volume, bid-ask slippage, and funding liquidity."
        badge={<Badge variant="warning">Sample Liquidity Preview</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Portfolio Exit Window" value="< 1 Day" deltaType="positive" subtitle="At 20% ADTV limit" />
        <MetricCard title="Weighted Avg Spread" value="2.4 bps" deltaType="positive" subtitle="Tight Large-Cap Depth" />
        <MetricCard title="Stressed Slippage (3x)" value="7.8 bps" subtitle="Shock Volume Model" />
        <MetricCard title="Cash Buffer" value="9.5%" deltaType="positive" subtitle="Immediate Liquidity" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-4">
          <SectionHeader title="Market & Funding Liquidity Breakdown" subtitle="Position exit cost & turnover velocity" />
          <DataTable columns={columns} data={LIQUIDITY_ROWS} rowKey={(r) => r.symbol} />
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <SectionHeader title="Liquidation Capacity" subtitle="Share of portfolio convertible within horizon" />
          <div className="space-y-3.5 pt-1">
            <ProgressBar label="Same-Day (T+0)" value={86} valueLabel="86%" tone="positive" />
            <ProgressBar label="1–3 Days" value={100} valueLabel="100%" tone="primary" />
            <ProgressBar label="Stressed Volume (50% ADTV Drop)" value={78} valueLabel="78%" tone="cyan" />
          </div>
        </Card>
      </div>
    </div>
  );
}
