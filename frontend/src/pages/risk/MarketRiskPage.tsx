import * as React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  RiskScoreIndicator,
  SectionHeader,
  Tabs,
} from '@/components/common';
import { useBackendVarAndEs } from '@/hooks/useRiskVisionApi';
import { useAppContext } from '@/contexts/AppContext';
import { formatCurrency } from '@/utils/format';

const SAMPLE_PORTFOLIO_RETURNS = [
  0.012, -0.018, 0.008, -0.004, 0.015, -0.029, 0.006, 0.011, -0.014, 0.009,
  -0.036, 0.019, 0.004, -0.009, 0.013, -0.021, 0.007, -0.006, 0.016, -0.012,
  0.005, -0.024, 0.011, 0.008, -0.017, 0.014, -0.003, 0.010, -0.027, 0.009,
];

const RETURN_BUCKETS = [
  { bucket: '-4%', freq: 2 },
  { bucket: '-3%', freq: 5 },
  { bucket: '-2%', freq: 11 },
  { bucket: '-1%', freq: 24 },
  { bucket: '0%', freq: 42 },
  { bucket: '+1%', freq: 31 },
  { bucket: '+2%', freq: 14 },
  { bucket: '+3%', freq: 6 },
];

export function MarketRiskPage() {
  const { currency } = useAppContext();
  const [method, setMethod] = React.useState<'historical' | 'parametric' | 'monte_carlo'>('historical');
  const [confidence, setConfidence] = React.useState('0.95');
  const [horizon, setHorizon] = React.useState('1');

  const portfolioValue = 1_000_000;
  const { data, isLoading, isError, refetch } = useBackendVarAndEs(
    SAMPLE_PORTFOLIO_RETURNS,
    method,
    Number(confidence),
    Number(horizon),
    portfolioValue
  );

  const varDetails = data?.varRes?.details as Record<string, unknown> | undefined;
  const esDetails = data?.esRes?.details as Record<string, unknown> | undefined;
  const varMeta = data?.varRes?.meta as { warnings?: string[]; method?: string } | undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market Risk"
        description="Backend-computed Historical, Parametric, and Monte Carlo Value at Risk (VaR) and Expected Shortfall (CVaR)."
        badge={<Badge variant={data ? 'positive' : 'warning'}>SciPy / NumPy Engine Connected</Badge>}
      />

      <DataFreshnessBanner
        methodology={varMeta?.method ? `Method: ${varMeta.method}` : undefined}
        warnings={varMeta?.warnings}
      />

      <FilterBar>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            activeId={method}
            onChange={(id) => setMethod(id as 'historical' | 'parametric' | 'monte_carlo')}
            items={[
              { id: 'historical', label: 'Historical' },
              { id: 'parametric', label: 'Parametric (Normal)' },
              { id: 'monte_carlo', label: 'Monte Carlo' },
            ]}
          />
          <Tabs
            activeId={confidence}
            onChange={setConfidence}
            items={[
              { id: '0.95', label: '95%' },
              { id: '0.975', label: '97.5%' },
              { id: '0.99', label: '99%' },
            ]}
          />
          <Tabs
            activeId={horizon}
            onChange={setHorizon}
            items={[
              { id: '1', label: '1-Day' },
              { id: '10', label: '10-Day' },
            ]}
          />
        </div>
      </FilterBar>

      {isError && (
        <ErrorState
          title="Unable to compute VaR / Expected Shortfall"
          message="Could not connect to /api/v1/analytics/portfolio/var."
          onRetry={() => void refetch()}
        />
      )}

      {isLoading ? (
        <LoadingState variant="cards" rows={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <MetricCard
            title={`VaR (${Number(confidence) * 100}%) Loss`}
            value={
              varDetails
                ? formatCurrency(Number(varDetails.estimated_loss), currency)
                : '—'
            }
            delta={varDetails ? `${Number(varDetails.var_percent).toFixed(2)}%` : undefined}
            deltaType="negative"
            subtitle={`${horizon}D • ${method}`}
          />
          <MetricCard
            title={`Expected Shortfall (${Number(confidence) * 100}%)`}
            value={
              esDetails
                ? formatCurrency(Number(esDetails.estimated_loss), currency)
                : '—'
            }
            delta={esDetails ? `${Number(esDetails.expected_shortfall_percent).toFixed(2)}%` : undefined}
            deltaType="negative"
            subtitle="Conditional Tail Mean"
          />
          <MetricCard
            title="Portfolio Base Value"
            value={formatCurrency(portfolioValue, currency)}
            subtitle="Reference Notional"
          />
          <MetricCard
            title="Observations"
            value={`${SAMPLE_PORTFOLIO_RETURNS.length} Days`}
            subtitle="Loss Sign: Non-Negative"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-4">
          <SectionHeader
            title="Return Distribution & Tail Loss Region"
            subtitle={String(varDetails?.assumptions ?? 'Empirical and parametric loss distribution')}
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={RETURN_BUCKETS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                <Bar dataKey="freq" name="Trading Days" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <SectionHeader title="Market Risk Score" subtitle="Tail-risk sensitivity" />
          <div className="flex justify-center">
            <RiskScoreIndicator score={46} size="lg" label="Moderate Market Risk" />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed border-t border-[#E5EAF1] pt-3">
            {String(
              varDetails?.assumptions ??
                'VaR is displayed as a non-negative estimated loss amount. Expected Shortfall measures average loss beyond the VaR threshold.'
            )}
          </p>
        </Card>
      </div>
    </div>
  );
}
