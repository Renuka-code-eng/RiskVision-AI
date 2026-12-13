import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookmarkPlus, Cpu, ShieldAlert, Sparkles } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  DataFreshnessBanner,
  DateRangePicker,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  NewsCard,
  PageHeader,
  RiskBadge,
  RiskScoreIndicator,
  SearchInput,
  SectionHeader,
  Tabs,
} from '@/components/common';
import { AiInsightCard, SourceCitationCard } from '@/components/ai';
import { LightweightPriceChart } from '@/components/charts';
import { SAMPLE_STOCKS } from '@/data/mockMarketData';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  useAddWatchlistItem,
  useGenerateAiStockAnalysis,
  useNewsFeed,
  useStockBackendAnalytics,
  useWatchlists,
  type StockIntelligenceResponse,
} from '@/hooks/useRiskVisionApi';
import { formatCurrency, formatSignedPercent } from '@/utils/format';
import type { CurrencyCode, DateRangeValue, NewsItem, RiskLevel } from '@/types';

export function StockAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: watchlists } = useWatchlists();
  const defaultWatchlistId = watchlists?.items?.[0]?.id ?? null;
  const addWatchlistItem = useAddWatchlistItem(defaultWatchlistId);

  const urlQuery = searchParams.get('q') || '';
  const urlSymbol = (searchParams.get('symbol') || 'INFY').toUpperCase();

  const [search, setSearch] = React.useState(urlQuery);
  const [selectedSymbol, setSelectedSymbol] = React.useState(urlSymbol);
  const [chartMode, setChartMode] = React.useState<'candlestick' | 'area'>('candlestick');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ preset: '3M' });
  const [quickAi, setQuickAi] = React.useState<Record<string, StockIntelligenceResponse>>({});
  const generateQuickAi = useGenerateAiStockAnalysis();

  React.useEffect(() => {
    setSelectedSymbol(urlSymbol);
  }, [urlSymbol]);

  React.useEffect(() => {
    if (urlQuery) setSearch(urlQuery);
  }, [urlQuery]);

  const matchingStocks = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SAMPLE_STOCKS;
    return SAMPLE_STOCKS.filter(
      (s) =>
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
    );
  }, [search]);

  const stock =
    SAMPLE_STOCKS.find((s) => s.symbol === selectedSymbol) ||
    matchingStocks[0] ||
    SAMPLE_STOCKS[0];

  const {
    data: backendResp,
    isLoading: analyticsLoading,
    isError: analyticsError,
    refetch: refetchAnalytics,
  } = useStockBackendAnalytics(stock.symbol, stock.exchange, dateRange.preset);

  const { data: newsResp } = useNewsFeed({ q: stock.symbol });

  const calc = backendResp?.data;
  const calcAvailable = Boolean(calc?.available && calc?.bars?.length);
  const chartData = calcAvailable
    ? calc!.bars.map((b) => ({
        time: b.timestamp.slice(0, 10),
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
      }))
    : [];

  const relatedNews: NewsItem[] = React.useMemo(
    () =>
      (newsResp?.items ?? []).slice(0, 5).map((r) => ({
        id: r.external_id,
        title: r.title,
        summary: r.summary || '',
        category: (r.category as NewsItem['category']) || 'market',
        publisher: r.publisher,
        sourceUrl: r.source_url,
        country: r.country,
        sentiment: r.sentiment,
        impactLevel:
          r.sentiment === 'negative' ? 'high' : r.sentiment === 'mixed' ? 'elevated' : 'moderate',
        relatedSymbols: r.related_symbols,
        publishedAt: r.published_at,
        aiImpactNote: `${r.provider_name} • Retrieved ${new Date(r.retrieved_at).toLocaleDateString()}`,
      })),
    [newsResp?.items]
  );

  const handleSelectStock = (symbol: string) => {
    setSelectedSymbol(symbol);
    setSearchParams({ symbol });
  };

  const handleAddToWatchlist = async () => {
    if (!isAuthenticated || !defaultWatchlistId) {
      addToast({
        title: 'Sign in required to save',
        description: 'Sign in and create a watchlist to persist tracked equities in Supabase.',
        variant: 'warning',
      });
      return;
    }
    try {
      await addWatchlistItem.mutateAsync({
        symbol: stock.symbol,
        exchange: stock.exchange,
        risk_threshold: calc?.risk_score?.score ?? 50,
      });
      addToast({ title: `${stock.symbol} added to watchlist`, variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not add to watchlist',
        description: err instanceof Error ? err.message : 'Request failed',
        variant: 'error',
      });
    }
  };

  const handleQuickAi = async () => {
    try {
      const res = await generateQuickAi.mutateAsync({
        symbol: stock.symbol,
        exchange: stock.exchange,
        period: dateRange.preset,
      });
      setQuickAi((prev) => ({ ...prev, [stock.symbol]: res }));
    } catch {
      // Visualized inside card ErrorState
    }
  };

  const quickAiErr = generateQuickAi.error;
  const quickAiQuota =
    quickAiErr instanceof ApiClientError && quickAiErr.code === 'AI_PROVIDER_QUOTA_EXHAUSTED';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Analysis"
        description="Real provider OHLCV bars and deterministic Python/NumPy quantitative calculations."
        badge={
          <Badge variant={calcAvailable ? 'positive' : 'warning'}>
            {calcAvailable ? 'Live Quant Engine Connected' : 'Live Market Data Unavailable'}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<BookmarkPlus className="h-3.5 w-3.5" />}
              isLoading={addWatchlistItem.isPending}
              onClick={handleAddToWatchlist}
            >
              Add to Watchlist
            </Button>
            <Button asChild size="sm" leftIcon={<Cpu className="h-3.5 w-3.5" />}>
              <Link to={`/ai-stock-intelligence?symbol=${stock.symbol}`}>
                AI Stock Intelligence
              </Link>
            </Button>
          </>
        }
      />

      <DataFreshnessBanner
        freshness={calc?.freshness}
        warnings={calc?.warnings}
        methodology={
          calcAvailable && calc?.risk_score && calc?.volatility
            ? `Risk Scoring v${calc.risk_score.methodology_version} • ${calc.volatility.trading_periods_per_year}d convention`
            : undefined
        }
      />

      <FilterBar>
        <div className="w-full sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Search symbol or company..." />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {matchingStocks.map((item) => (
            <button
              key={item.symbol}
              type="button"
              onClick={() => handleSelectStock(item.symbol)}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                item.symbol === stock.symbol
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#F7F9FC] text-[#172033] border-[#E5EAF1] hover:border-[#CBD5E1]'
              }`}
            >
              {item.symbol}
            </button>
          ))}
        </div>
      </FilterBar>

      {analyticsError && (
        <ErrorState
          title="Live market data unavailable"
          message="Could not reach /api/v1/stocks/{symbol}/analytics. Ensure FastAPI is running."
          onRetry={() => void refetchAnalytics()}
        />
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#2563EB]/10 text-sm font-bold text-[#2563EB]">
              {stock.symbol.slice(0, 4)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#172033]">{stock.name}</h2>
                <Badge variant="neutral">
                  {stock.symbol}.{stock.exchange}
                </Badge>
                {calcAvailable && calc?.risk_score?.classification && (
                  <RiskBadge
                    level={(calc.risk_score.band_key as RiskLevel) || 'moderate'}
                    customLabel={calc.risk_score.classification}
                  />
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                {stock.sector} • {stock.country}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            {calcAvailable && calc?.latest_price != null ? (
              <>
                <span className="rv-tabular text-2xl font-bold text-[#172033]">
                  {formatCurrency(calc.latest_price, (calc.currency as CurrencyCode) || stock.currency)}
                </span>
                {calc.performance && (
                  <Badge variant={calc.performance.total_return_percent >= 0 ? 'positive' : 'negative'}>
                    {formatSignedPercent(calc.performance.total_return_percent)} ({dateRange.preset})
                  </Badge>
                )}
              </>
            ) : (
              <Badge variant="warning">Live market data unavailable</Badge>
            )}
          </div>
        </div>
      </Card>

      {analyticsLoading ? (
        <LoadingState variant="panel" />
      ) : !calcAvailable ? (
        <ErrorState
          title="Live market data unavailable"
          message={calc?.status_message || 'Provider returned no historical price bars for this security.'}
          onRetry={() => void refetchAnalytics()}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5EAF1] pb-3">
              <SectionHeader
                title="Historical Price Performance"
                subtitle="TradingView Lightweight Charts powered by validated provider OHLCV"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Tabs
                  activeId={chartMode}
                  onChange={(id) => setChartMode(id as 'candlestick' | 'area')}
                  items={[
                    { id: 'candlestick', label: 'Candles' },
                    { id: 'area', label: 'Area' },
                  ]}
                />
                <DateRangePicker value={dateRange} onChange={setDateRange} />
              </div>
            </div>
            <LightweightPriceChart data={chartData} mode={chartMode} height={300} />
          </Card>

          <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
            <SectionHeader
              title="Backend Risk & Stability"
              subtitle="Calculated via NumPy / Pandas"
            />
            <div className="flex justify-center">
              <RiskScoreIndicator
                score={Math.round(calc?.risk_score?.score ?? 0)}
                label={calc?.risk_score?.classification ?? 'Composite Score'}
                size="lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Volatility (Ann.)</p>
                <p className="rv-tabular mt-1 text-sm font-bold text-[#172033]">
                  {calc?.volatility ? `${calc.volatility.annualized_volatility_percent.toFixed(2)}%` : '—'}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">CAGR (Ann.)</p>
                <p className="rv-tabular mt-1 text-sm font-bold text-[#172033]">
                  {calc?.performance ? `${calc.performance.cagr_percent.toFixed(2)}%` : '—'}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Sharpe Ratio</p>
                <p className="rv-tabular mt-1 text-sm font-bold text-[#16A34A]">
                  {calc?.sharpe?.sharpe_ratio ?? '—'}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Max Drawdown</p>
                <p className="rv-tabular mt-1 text-sm font-bold text-[#DC2626]">
                  {calc?.drawdown ? `${calc.drawdown.max_drawdown_percent.toFixed(2)}%` : '—'}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <section aria-label="Liquidity and quantitative summary">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <MetricCard title="Exchange" value={`${stock.exchange}`} subtitle={stock.country} />
          <MetricCard
            title="Prev Close"
            value={
              calcAvailable && calc?.previous_close != null
                ? formatCurrency(calc.previous_close, (calc.currency as CurrencyCode) || stock.currency)
                : 'Unavailable'
            }
            subtitle="Last Close"
          />
          <MetricCard
            title="Best Session"
            value={calc?.performance ? `${calc.performance.best_period_return.toFixed(2)}%` : '—'}
            subtitle="Window Max"
          />
          <MetricCard
            title="Worst Session"
            value={calc?.performance ? `${calc.performance.worst_period_return.toFixed(2)}%` : '—'}
            deltaType="negative"
            subtitle="Window Min"
          />
          <MetricCard
            title="Avg Daily Vol"
            value={calc?.liquidity ? `${(calc.liquidity.average_daily_volume / 1_000_000).toFixed(2)}M` : '—'}
            subtitle="Liquidity"
          />
          <MetricCard
            title="Amihud Proxy"
            value={calc?.liquidity?.amihud_illiquidity_per_million != null ? `${calc.liquidity.amihud_illiquidity_per_million.toFixed(4)}` : '—'}
            subtitle="Per 1M Turnover"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <SectionHeader
            title="Company Risk Disclosures"
            subtitle="Operational, financial, and governance focus areas"
            action={<ShieldAlert className="h-4 w-4 text-[#D97706]" />}
          />
          <div className="space-y-3">
            {stock.companyRisks.map((risk) => (
              <div
                key={risk.title}
                className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#172033]">{risk.title}</p>
                  <RiskBadge level={risk.severity} customLabel={risk.status} />
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{risk.summary}</p>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-3">
          <SectionHeader
            title="Related Live News Coverage"
            subtitle={`Articles retrieved independently of AI for ${stock.symbol}`}
          />
          {relatedNews.length > 0 ? (
            relatedNews.map((item) => <NewsCard key={item.id} item={item} />)
          ) : (
            <EmptyState
              title="No matching live articles"
              description={`No recent news feed items matched ${stock.symbol}.`}
            />
          )}
        </div>
      </div>

      {/* Inline Phase 6/7 OpenAI Stock Intelligence Trigger */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeader
            title={`AI Research Synthesis — ${stock.symbol}.${stock.exchange}`}
            subtitle="OpenAI executive brief grounded in calculated analytics and retrieved news"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              isLoading={generateQuickAi.isPending}
              onClick={() => void handleQuickAi()}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              {quickAi[stock.symbol] ? 'Refresh AI Brief' : 'Generate AI Stock Analysis'}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={`/ai-stock-intelligence?symbol=${stock.symbol}`}>
                Open Full Deep-Dive
              </Link>
            </Button>
          </div>
        </div>

        {generateQuickAi.isError && (
          <ErrorState
            title={
              quickAiQuota
                ? 'OpenAI API quota exhausted — quantitative metrics remain active above'
                : 'AI brief unavailable — quantitative metrics remain active above'
            }
            message={
              quickAiErr instanceof Error
                ? quickAiErr.message
                : 'Unable to connect to /api/v1/ai/stock-analysis.'
            }
            onRetry={
              quickAiErr instanceof ApiClientError && !quickAiErr.retryable
                ? undefined
                : () => void handleQuickAi()
            }
          />
        )}

        {quickAi[stock.symbol] && (
          <div className="space-y-3">
            <AiInsightCard
              title={`Executive Summary (${quickAi[stock.symbol].model_name})`}
              badgeLabel={`${quickAi[stock.symbol].confidence_level.toUpperCase()} Confidence`}
              summary={`${quickAi[stock.symbol].executive_summary.company_overview} ${quickAi[stock.symbol].executive_summary.financial_health_assessment}`}
              facts={[
                ...quickAi[stock.symbol].executive_summary.positive_factors.slice(0, 2),
                ...quickAi[stock.symbol].executive_summary.main_risks.slice(0, 2),
              ]}
              uncertaintyNote={quickAi[stock.symbol].disclaimer}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {quickAi[stock.symbol].source_citations.slice(0, 2).map((c, idx) => (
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
          </div>
        )}
      </Card>
    </div>
  );
}
