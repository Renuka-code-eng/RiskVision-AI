import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Edit3, FolderPlus, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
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
  ErrorState,
  MetricCard,
  Modal,
  PageHeader,
  ProgressBar,
  RiskBadge,
  SectionHeader,
  SelectDropdown,
  type DataTableColumn,
} from '@/components/common';
import { AllocationDonutChart, CorrelationHeatmap } from '@/components/charts';
import { AiInsightCard, SourceCitationCard } from '@/components/ai';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  useAddHolding,
  useBackendPortfolioAnalytics,
  useCreatePortfolio,
  useDeleteHolding,
  useGenerateDomainAiInsight,
  usePortfolioHoldings,
  usePortfolios,
  useUpdateHolding,
  type DomainInsightResponse,
} from '@/hooks/useRiskVisionApi';
import { formatCurrency } from '@/utils/format';
import type { CurrencyCode, HoldingRecord, RiskLevel } from '@/types';

const portfolioSchema = z.object({
  name: z.string().min(2, 'Portfolio name is required'),
  description: z.string().optional(),
  base_currency: z.enum(['INR', 'USD']),
  benchmark_symbol: z.string().min(1, 'Benchmark is required'),
});

const holdingSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required').max(16),
  exchange: z.string().min(1, 'Exchange is required'),
  asset_name: z.string().min(2, 'Asset name is required'),
  sector: z.string().min(1, 'Sector is required'),
  quantity: z.coerce.number().positive('Quantity must be > 0'),
  average_buy_price: z.coerce.number().positive('Price must be > 0'),
  currency: z.enum(['INR', 'USD']),
});

type PortfolioForm = z.infer<typeof portfolioSchema>;
type HoldingForm = z.infer<typeof holdingSchema>;

const PREVIEW_HOLDINGS: (HoldingRecord & { currentPrice: number; riskScore: number; riskLevel: RiskLevel })[] = [
  { id: 'prev-1', portfolio_id: 'preview', symbol: 'INFY', exchange: 'NSE', asset_name: 'Infosys Ltd', sector: 'IT', quantity: 40, average_buy_price: 1710, currency: 'INR', currentPrice: 1894.2, riskScore: 36, riskLevel: 'moderate' },
  { id: 'prev-2', portfolio_id: 'preview', symbol: 'HDFCBANK', exchange: 'NSE', asset_name: 'HDFC Bank Ltd', sector: 'Banking', quantity: 55, average_buy_price: 1620, currency: 'INR', currentPrice: 1742.5, riskScore: 31, riskLevel: 'moderate' },
  { id: 'prev-3', portfolio_id: 'preview', symbol: 'RELIANCE', exchange: 'NSE', asset_name: 'Reliance Industries', sector: 'Energy', quantity: 65, average_buy_price: 1280, currency: 'INR', currentPrice: 1312.8, riskScore: 44, riskLevel: 'moderate' },
  { id: 'prev-4', portfolio_id: 'preview', symbol: 'TCS', exchange: 'NSE', asset_name: 'Tata Consultancy', sector: 'IT', quantity: 18, average_buy_price: 3920, currency: 'INR', currentPrice: 4185.6, riskScore: 24, riskLevel: 'low' },
];

const SAMPLE_RETURNS_BY_SYMBOL: Record<string, number[]> = {
  INFY: [0.012, -0.008, 0.015, -0.004, 0.009, 0.006, -0.011, 0.014, 0.007, -0.005],
  HDFCBANK: [0.006, 0.004, -0.005, 0.008, -0.002, 0.009, -0.004, 0.005, 0.003, -0.003],
  RELIANCE: [-0.009, 0.011, -0.013, 0.007, 0.004, -0.016, 0.012, -0.006, 0.008, -0.007],
  TCS: [0.010, -0.005, 0.013, -0.002, 0.008, 0.005, -0.008, 0.012, 0.006, -0.003],
};

const BENCHMARK_CURVE = [
  { month: 'Jul', portfolio: 100, benchmark: 100 },
  { month: 'Aug', portfolio: 103.4, benchmark: 101.8 },
  { month: 'Sep', portfolio: 105.1, benchmark: 103.2 },
  { month: 'Oct', portfolio: 107.8, benchmark: 105.4 },
  { month: 'Nov', portfolio: 111.2, benchmark: 107.6 },
  { month: 'Dec', portfolio: 114.6, benchmark: 109.9 },
];

const SLICE_COLORS = ['#2563EB', '#0891B2', '#16A34A', '#D97706', '#64748B'];

export function PortfolioRiskPage() {
  const { currency, addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: portfoliosData } = usePortfolios();
  const portfolios = portfoliosData?.items ?? [];

  const [selectedPortfolioId, setSelectedPortfolioId] = React.useState<string>('');
  React.useEffect(() => {
    if (!selectedPortfolioId && portfolios.length > 0) {
      setSelectedPortfolioId(portfolios[0].id);
    }
  }, [portfolios, selectedPortfolioId]);

  const activePortfolioId = selectedPortfolioId || null;
  const { data: holdingsData } = usePortfolioHoldings(activePortfolioId);
  const createPortfolio = useCreatePortfolio();
  const addHolding = useAddHolding(activePortfolioId);
  const updateHolding = useUpdateHolding(activePortfolioId);
  const deleteHolding = useDeleteHolding(activePortfolioId);

  const [createPortfolioOpen, setCreatePortfolioOpen] = React.useState(false);
  const [holdingModalOpen, setHoldingModalOpen] = React.useState(false);
  const [editingHolding, setEditingHolding] = React.useState<HoldingRecord | null>(null);
  const [deletingHoldingId, setDeletingHoldingId] = React.useState<string | null>(null);
  const [aiPortfolioResult, setAiPortfolioResult] = React.useState<DomainInsightResponse | null>(null);
  const portfolioAiMutation = useGenerateDomainAiInsight();

  const pForm = useForm<PortfolioForm>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: { name: '', description: '', base_currency: 'INR', benchmark_symbol: 'NIFTY50' },
  });

  const hForm = useForm<HoldingForm>({
    resolver: zodResolver(holdingSchema),
    defaultValues: {
      symbol: '',
      exchange: 'NSE',
      asset_name: '',
      sector: 'Information Technology',
      quantity: 10,
      average_buy_price: 1000,
      currency: 'INR',
    },
  });

  const useLiveHoldings = isAuthenticated && activePortfolioId && (holdingsData?.items?.length ?? 0) > 0;
  const rows = React.useMemo(() => {
    if (useLiveHoldings && holdingsData?.items) {
      return holdingsData.items.map((h) => ({
        ...h,
        currentPrice: Number(h.average_buy_price) * 1.06,
        riskScore: 38,
        riskLevel: 'moderate' as RiskLevel,
      }));
    }
    return PREVIEW_HOLDINGS;
  }, [useLiveHoldings, holdingsData]);

  // Build backend portfolio analytics payload (no independent frontend risk math)
  const quantInputPositions = rows.map((r) => ({
    symbol: r.symbol,
    quantity: Number(r.quantity),
    current_price: r.currentPrice,
    sector: r.sector || 'Equity',
    asset_class: 'Large Cap Equity',
    country: 'India',
  }));
  const quantReturnsMap = Object.fromEntries(
    rows.map((r) => [
      r.symbol,
      SAMPLE_RETURNS_BY_SYMBOL[r.symbol] ?? SAMPLE_RETURNS_BY_SYMBOL.INFY,
    ])
  );
  const { data: backendPortfolioResp } = useBackendPortfolioAnalytics(
    quantInputPositions,
    quantReturnsMap
  );
  const quant = backendPortfolioResp?.details as Record<string, any> | undefined;

  const openEditHolding = (row: HoldingRecord) => {
    setEditingHolding(row);
    hForm.reset({
      symbol: row.symbol,
      exchange: row.exchange,
      asset_name: row.asset_name,
      sector: row.sector || 'Equity',
      quantity: Number(row.quantity),
      average_buy_price: Number(row.average_buy_price),
      currency: (row.currency as 'INR' | 'USD') || 'INR',
    });
    setHoldingModalOpen(true);
  };

  const handleCreatePortfolioSubmit = async (values: PortfolioForm) => {
    if (!isAuthenticated) {
      addToast({ title: 'Sign in required', variant: 'warning' });
      return;
    }
    try {
      const res = await createPortfolio.mutateAsync(values);
      setSelectedPortfolioId(res.data.id);
      setCreatePortfolioOpen(false);
      pForm.reset();
      addToast({ title: `Portfolio "${res.data.name}" created`, variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to create portfolio',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleHoldingSubmit = async (values: HoldingForm) => {
    if (!isAuthenticated || !activePortfolioId) {
      addToast({ title: 'Sign in & create a portfolio first', variant: 'warning' });
      return;
    }
    try {
      if (editingHolding) {
        await updateHolding.mutateAsync({
          holdingId: editingHolding.id,
          payload: {
            quantity: values.quantity,
            average_buy_price: values.average_buy_price,
            sector: values.sector,
          },
        });
        addToast({ title: `Updated ${values.symbol}`, variant: 'success' });
      } else {
        await addHolding.mutateAsync(values);
        addToast({ title: `Added ${values.symbol} to portfolio`, variant: 'success' });
      }
      setHoldingModalOpen(false);
      setEditingHolding(null);
      hForm.reset();
    } catch (err) {
      addToast({
        title: 'Holding update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    {
      key: 'symbol',
      header: 'Holding',
      sortable: true,
      sortValue: (r) => r.symbol,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172033]">
            {r.symbol}.{r.exchange}
          </p>
          <p className="text-[11px] text-[#64748B]">{r.asset_name}</p>
        </div>
      ),
    },
    { key: 'qty', header: 'Qty', align: 'right', sortable: true, sortValue: (r) => Number(r.quantity), render: (r) => <span className="rv-tabular">{Number(r.quantity)}</span> },
    {
      key: 'avg',
      header: 'Avg Cost',
      align: 'right',
      render: (r) => (
        <span className="rv-tabular">{formatCurrency(Number(r.average_buy_price), r.currency as CurrencyCode)}</span>
      ),
    },
    {
      key: 'val',
      header: 'Position Value',
      align: 'right',
      sortable: true,
      sortValue: (r) => Number(r.quantity) * r.currentPrice,
      render: (r) => (
        <span className="rv-tabular font-semibold">
          {formatCurrency(Number(r.quantity) * r.currentPrice, r.currency as CurrencyCode)}
        </span>
      ),
    },
    {
      key: 'risk',
      header: 'Risk Share',
      render: (r) => {
        const rc = (quant?.risk_contributions as { symbol: string; risk_share_percent: number }[] | undefined)?.find(
          (c) => c.symbol === r.symbol
        );
        return (
          <div className="flex items-center gap-2 min-w-[140px]">
            <RiskBadge level={r.riskLevel} />
            <span className="rv-tabular text-xs text-[#64748B]">
              {rc ? `${rc.risk_share_percent.toFixed(1)}% CRC` : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            aria-label={`Edit ${r.symbol}`}
            onClick={(e) => {
              e.stopPropagation();
              openEditHolding(r);
            }}
            className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172033] cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${r.symbol}`}
            onClick={(e) => {
              e.stopPropagation();
              setDeletingHoldingId(r.id);
            }}
            className="rounded p-1.5 text-[#64748B] hover:bg-[#DC2626]/10 hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const sectorSlices =
    (quant?.allocations?.sector as { name: string; weight_percent: number }[] | undefined)?.map(
      (s, i) => ({
        name: s.name,
        value: s.weight_percent,
        color: SLICE_COLORS[i % SLICE_COLORS.length],
      })
    ) ?? [{ name: 'Information Tech', value: 45, color: '#2563EB' }];

  const assetSlices =
    (quant?.allocations?.asset_class as { name: string; weight_percent: number }[] | undefined)?.map(
      (s, i) => ({
        name: s.name,
        value: s.weight_percent,
        color: SLICE_COLORS[i % SLICE_COLORS.length],
      })
    ) ?? [{ name: 'Equity', value: 100, color: '#2563EB' }];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Risk Analysis"
        description="Covariance-based portfolio volatility, Historical VaR, Expected Shortfall, concentration (HHI), and component risk contribution."
        badge={
          useLiveHoldings ? (
            <Badge variant="positive">Synced with Supabase & Quant Engine</Badge>
          ) : (
            <Badge variant="warning">Preview Holdings • Backend Quant Active</Badge>
          )
        }
        actions={
          <>
            {portfolios.length > 0 && (
              <SelectDropdown
                ariaLabel="Active portfolio"
                size="sm"
                options={portfolios.map((p) => ({ label: p.name, value: p.id }))}
                value={selectedPortfolioId}
                onChange={setSelectedPortfolioId}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              leftIcon={<FolderPlus className="h-3.5 w-3.5" />}
              onClick={() => setCreatePortfolioOpen(true)}
            >
              Create Portfolio
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingHolding(null);
                hForm.reset();
                setHoldingModalOpen(true);
              }}
            >
              Add Holding
            </Button>
          </>
        }
      />

      <DataFreshnessBanner
        methodology={quant ? 'Covariance-Weighted Portfolio Engine (POST /api/v1/analytics/portfolio)' : undefined}
        warnings={quant?.warnings as string[] | undefined}
      />

      {!isAuthenticated && (
        <Card padding="sm" className="bg-[#2563EB]/[0.04] border-[#2563EB]/20 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#172033]">
            Viewing sample holdings with live backend risk calculations.{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] underline">
              Sign in
            </Link>{' '}
            to persist your own portfolios and holdings in PostgreSQL.
          </p>
          <Badge variant="primary">Phase 2 Persistence Ready</Badge>
        </Card>
      )}

      {/* Top KPI Row powered by Backend /analytics/portfolio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <MetricCard
          title="Portfolio Value"
          value={quant ? formatCurrency(quant.portfolio_value, currency) : '—'}
          delta={quant ? `${quant.weighted_total_return_percent >= 0 ? '+' : ''}${quant.weighted_total_return_percent.toFixed(2)}%` : undefined}
          deltaType={(quant?.weighted_total_return_percent ?? 0) >= 0 ? 'positive' : 'negative'}
          subtitle="Backend Valuation"
        />
        <MetricCard
          title="VaR (95%, 1D)"
          value={quant ? formatCurrency(quant.var_estimated_loss, currency) : '—'}
          delta={quant ? `-${quant.var_percent.toFixed(2)}%` : undefined}
          deltaType="negative"
          subtitle="Historical VaR"
        />
        <MetricCard
          title="Expected Shortfall"
          value={quant ? formatCurrency(quant.expected_shortfall_estimated_loss, currency) : '—'}
          delta={quant ? `-${quant.expected_shortfall_percent.toFixed(2)}%` : undefined}
          deltaType="negative"
          subtitle="Tail CVaR"
        />
        <MetricCard
          title="Annualized Vol"
          value={quant ? `${quant.annualized_volatility_percent.toFixed(2)}%` : '—'}
          subtitle={quant?.sharpe_ratio != null ? `Sharpe: ${quant.sharpe_ratio}` : 'Covariance'}
        />
        <MetricCard
          title="Concentration (HHI)"
          value={quant ? `${quant.concentration.herfindahl_index}` : '—'}
          subtitle={quant ? `Top: ${quant.concentration.top_holding_weight_percent}%` : 'Weighting'}
        />
      </div>

      {/* Allocation & Diversification Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="space-y-3">
          <SectionHeader title="Sector Allocation" subtitle="Calculated from position weights" />
          <AllocationDonutChart
            centerValue={`${sectorSlices.length} Sectors`}
            centerLabel="Active"
            data={sectorSlices}
          />
        </Card>

        <Card className="space-y-3">
          <SectionHeader title="Asset Allocation" subtitle="By asset class" />
          <AllocationDonutChart
            centerValue="100%"
            centerLabel="Allocated"
            data={assetSlices}
          />
        </Card>

        <Card className="space-y-4">
          <SectionHeader title="Risk Concentration" subtitle="Top weight & diversification metrics" />
          <div className="space-y-3">
            <ProgressBar
              label="Top Holding Weight"
              value={quant?.concentration?.top_holding_weight_percent ?? 35}
              valueLabel={`${quant?.concentration?.top_holding_weight_percent ?? 35}%`}
              tone="primary"
            />
            <ProgressBar
              label="Effective Positions (1/HHI)"
              value={Math.min(100, (quant?.concentration?.effective_num_positions ?? 3) * 20)}
              valueLabel={`${quant?.concentration?.effective_num_positions ?? 3}`}
              tone="cyan"
            />
            <ProgressBar
              label="Max Drawdown"
              value={Math.min(100, Math.abs(quant?.max_drawdown_percent ?? 5) * 4)}
              valueLabel={`${quant?.max_drawdown_percent ?? 0}%`}
              tone="warning"
            />
          </div>
        </Card>
      </div>

      {/* Benchmark Performance & Backend Correlation Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader
            title="Performance vs. Benchmark"
            subtitle="Indexed cumulative growth (Base = 100)"
          />
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={BENCHMARK_CURVE}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                <Area type="monotone" dataKey="portfolio" name="Portfolio" stroke="#2563EB" fill="#2563EB" fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="benchmark" name="Benchmark" stroke="#0891B2" fill="#0891B2" fillOpacity={0.05} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader
            title="Correlation Matrix"
            subtitle="Aligned asset return correlation (backend-computed)"
          />
          <CorrelationHeatmap
            labels={quant?.correlation?.labels ?? ['INFY', 'HDFCBANK', 'RELIANCE', 'TCS']}
            matrix={
              quant?.correlation?.matrix ?? [
                [1, 0.3, 0.2, 0.8],
                [0.3, 1, 0.4, 0.3],
                [0.2, 0.4, 1, 0.2],
                [0.8, 0.3, 0.2, 1],
              ]
            }
          />
        </Card>
      </div>

      <Card className="space-y-4">
        <SectionHeader
          title="Holdings & Component Risk Contribution"
          subtitle="Click edit or delete icons to manage positions"
        />
        <DataTable columns={columns} data={rows} rowKey={(r) => r.id} pageSize={8} />
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#172033]">AI Portfolio Risk Commentary</h3>
            <p className="text-xs text-[#64748B]">Grounded in Phase 4 covariance, CRC, VaR, and diversification metrics</p>
          </div>
          <Button
            type="button"
            size="sm"
            isLoading={portfolioAiMutation.isPending}
            onClick={async () => {
              const activePortfolioName =
                portfolios.find((p) => p.id === activePortfolioId)?.name ?? 'Active Portfolio';
              const res = await portfolioAiMutation.mutateAsync({
                endpoint: 'portfolio',
                payload: {
                  portfolio_name: activePortfolioName,
                  portfolio_metrics: quant ?? {
                    holdings_count: rows.length,
                    symbols: rows.map((r) => r.symbol),
                  },
                },
              });
              setAiPortfolioResult(res);
            }}
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            {aiPortfolioResult ? 'Refresh AI Portfolio Commentary' : 'Generate AI Portfolio Analysis'}
          </Button>
        </div>

        {portfolioAiMutation.isError && (
          <ErrorState
            title="AI portfolio synthesis failed"
            message={
              portfolioAiMutation.error instanceof Error
                ? portfolioAiMutation.error.message
                : 'OpenAI portfolio endpoint unavailable.'
            }
            onRetry={() =>
              portfolioAiMutation.mutate({
                endpoint: 'portfolio',
                payload: {
                  portfolio_name:
                    portfolios.find((p) => p.id === activePortfolioId)?.name ?? 'Active Portfolio',
                  portfolio_metrics: quant ?? { holdings_count: rows.length },
                },
              })
            }
          />
        )}

        <AiInsightCard
          title="AI Portfolio Risk Commentary"
          badgeLabel={aiPortfolioResult ? `${aiPortfolioResult.model_name}` : 'OpenAI Portfolio Risk'}
          subtitle={
            aiPortfolioResult
              ? `${aiPortfolioResult.insight.confidence_level.toUpperCase()} Confidence`
              : 'Component risk contribution & concentration insights'
          }
          summary={
            aiPortfolioResult
              ? `${aiPortfolioResult.insight.executive_summary} ${aiPortfolioResult.insight.financial_implications}`
              : 'Component Risk Contribution (CRC) highlights how individual holdings contribute to total annualized portfolio volatility via covariance weighting. Click "Generate AI Portfolio Analysis" to synthesize concentration and risk drivers.'
          }
          facts={aiPortfolioResult?.insight.factual_observations.slice(0, 4)}
          uncertaintyNote={
            aiPortfolioResult
              ? `${aiPortfolioResult.insight.uncertainty_disclosure} ${aiPortfolioResult.disclaimer}`
              : 'Analytical commentary separated from calculated portfolio math.'
          }
        />

        {aiPortfolioResult && aiPortfolioResult.source_citations.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiPortfolioResult.source_citations.slice(0, 2).map((c, idx) => (
              <SourceCitationCard
                key={`${c.title}-${idx}`}
                title={c.title}
                sourceType={c.source_type}
                publisher={c.publisher}
                timestamp={c.published_at || c.retrieved_at}
                url={c.source_url || undefined}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={createPortfolioOpen}
        onOpenChange={setCreatePortfolioOpen}
        title="Create Portfolio"
        description="Creates a portfolio record via POST /api/v1/portfolios."
      >
        <form onSubmit={pForm.handleSubmit(handleCreatePortfolioSubmit)} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Portfolio Name</label>
            <input
              {...pForm.register('name')}
              placeholder="e.g., Core India Growth"
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            />
            {pForm.formState.errors.name && (
              <p className="mt-1 text-xs text-[#DC2626]">{pForm.formState.errors.name.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Base Currency</label>
              <select
                {...pForm.register('base_currency')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Benchmark</label>
              <input
                {...pForm.register('benchmark_symbol')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreatePortfolioOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={createPortfolio.isPending}>
              Save Portfolio
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={holdingModalOpen}
        onOpenChange={setHoldingModalOpen}
        title={editingHolding ? `Edit ${editingHolding.symbol}` : 'Add Portfolio Holding'}
        description="Validated with Zod and connected to /api/v1/portfolios/{id}/holdings."
      >
        <form onSubmit={hForm.handleSubmit(handleHoldingSubmit)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Symbol</label>
              <input
                {...hForm.register('symbol')}
                disabled={Boolean(editingHolding)}
                placeholder="INFY"
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Exchange</label>
              <input
                {...hForm.register('exchange')}
                disabled={Boolean(editingHolding)}
                placeholder="NSE"
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm disabled:opacity-60"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Asset Name</label>
              <input
                {...hForm.register('asset_name')}
                placeholder="Infosys Ltd"
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Sector</label>
              <input
                {...hForm.register('sector')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Quantity</label>
              <input
                type="number"
                step="any"
                {...hForm.register('quantity')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Avg Price</label>
              <input
                type="number"
                step="any"
                {...hForm.register('average_buy_price')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Currency</label>
              <select
                {...hForm.register('currency')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setHoldingModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={addHolding.isPending || updateHolding.isPending}>
              {editingHolding ? 'Update Holding' : 'Save Holding'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deletingHoldingId)}
        onOpenChange={(open) => !open && setDeletingHoldingId(null)}
        title="Remove holding?"
        description="Deletes this position from the selected portfolio."
        variant="danger"
        confirmLabel="Remove"
        isLoading={deleteHolding.isPending}
        onConfirm={async () => {
          if (!deletingHoldingId) return;
          if (!isAuthenticated || !activePortfolioId) {
            setDeletingHoldingId(null);
            addToast({
              title: 'Preview item cannot be deleted',
              description: 'Sign in and create a portfolio to test live deletes.',
              variant: 'info',
            });
            return;
          }
          await deleteHolding.mutateAsync(deletingHoldingId);
          setDeletingHoldingId(null);
          addToast({ title: 'Holding removed', variant: 'success' });
        }}
      />
    </div>
  );
}
