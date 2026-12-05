import * as React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Badge,
  Button,
  Card,
  FilterBar,
  MetricCard,
  PageHeader,
  ProgressBar,
  SectionHeader,
  Tabs,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';

const CRISIS_REPLAYS: Record<
  string,
  { label: string; lossPct: number; recoveryMonths: number; stressedVar: string; breakdown: { sector: string; impact: number }[] }
> = {
  gfc2008: {
    label: '2008 Global Financial Crisis',
    lossPct: -34.8,
    recoveryMonths: 19,
    stressedVar: '-8.4%',
    breakdown: [
      { sector: 'Banking', impact: -44 },
      { sector: 'Energy', impact: -36 },
      { sector: 'IT Services', impact: -26 },
      { sector: 'Cash', impact: 0 },
    ],
  },
  covid2020: {
    label: '2020 Liquidity & Lockdown Shock',
    lossPct: -27.2,
    recoveryMonths: 7,
    stressedVar: '-6.9%',
    breakdown: [
      { sector: 'Banking', impact: -33 },
      { sector: 'Energy', impact: -31 },
      { sector: 'IT Services', impact: -18 },
      { sector: 'Cash', impact: 0 },
    ],
  },
  rates2022: {
    label: '2022 Global Rate Tightening Cycle',
    lossPct: -16.4,
    recoveryMonths: 10,
    stressedVar: '-4.2%',
    breakdown: [
      { sector: 'IT Services', impact: -24 },
      { sector: 'Banking', impact: -11 },
      { sector: 'Energy', impact: -8 },
      { sector: 'Cash', impact: 2 },
    ],
  },
};

export function StressTestingPage() {
  const { addToast } = useAppContext();
  const [crisisId, setCrisisId] = React.useState('covid2020');
  const active = CRISIS_REPLAYS[crisisId];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Stress Testing"
        description="Replay historical systemic market crises and extreme tail shocks against portfolio allocations."
        badge={<Badge variant="warning">Historical Replay Preview • Phase 7</Badge>}
        actions={
          <Button
            size="sm"
            onClick={() =>
              addToast({
                title: 'Stress Simulation Preview',
                description: `Showing illustrative ${active.label} impact. Live portfolio matrix shock runs in Phase 7.`,
                variant: 'info',
              })
            }
          >
            Run Stress Replay
          </Button>
        }
      />

      <FilterBar>
        <Tabs
          activeId={crisisId}
          onChange={setCrisisId}
          items={[
            { id: 'covid2020', label: '2020 COVID Shock' },
            { id: 'gfc2008', label: '2008 Financial Crisis' },
            { id: 'rates2022', label: '2022 Rate Cycle' },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Scenario Selected" value={active.label.split(' ')[0]} subtitle={active.label} />
        <MetricCard title="Estimated Peak Loss" value={`${active.lossPct}%`} deltaType="negative" subtitle="Drawdown Impact" />
        <MetricCard title="Stressed 1D VaR" value={active.stressedVar} deltaType="negative" subtitle="Tail Shock Regime" />
        <MetricCard title="Est. Recovery Horizon" value={`${active.recoveryMonths} mo`} subtitle="Historical Analog" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader title="Sector Shock Impact (%)" subtitle={`Estimated loss attribution under ${active.label}`} />
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={active.breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="sector" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                <Bar dataKey="impact" name="Estimated Impact %" fill="#DC2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader title="Capital Resilience Breakdown" subtitle="Post-shock equity survival buffer" />
          <div className="space-y-3.5">
            <ProgressBar label="Capital Retained" value={100 + active.lossPct} valueLabel={`${(100 + active.lossPct).toFixed(1)}%`} tone="primary" />
            <ProgressBar label="Liquidity Cushion" value={84} valueLabel="84 / 100" tone="positive" />
            <ProgressBar label="Drawdown Severity" value={Math.abs(active.lossPct) * 2} valueLabel={`${active.lossPct}%`} tone="negative" />
          </div>
        </Card>
      </div>
    </div>
  );
}
