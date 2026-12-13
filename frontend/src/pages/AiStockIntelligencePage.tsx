import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ApiClientError } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  ProgressBar,
  RiskBadge,
  SectionHeader,
  SelectDropdown,
} from '@/components/common';
import { AiInsightCard, AiResearchChatPanel } from '@/components/ai';
import { WorldRiskMap, type RegionPin } from '@/components/charts';
import { SAMPLE_STOCKS } from '@/data/mockMarketData';
import { useAppContext } from '@/contexts/AppContext';
import {
  useAiUsage,
  useGenerateAiStockAnalysis,
  useGlobalEventsFeed,
  useStockBackendAnalytics,
  type StockIntelligenceResponse,
} from '@/hooks/useRiskVisionApi';
import { formatCurrency, formatSignedPercent } from '@/utils/format';
import type { CurrencyCode, RiskLevel } from '@/types';

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function buildMarkdownReport(res: StockIntelligenceResponse): string {
  return [
    `# RiskVision AI — ${res.company} (${res.symbol}.${res.exchange})`,
    `- Analysis ID: ${res.analysis_id}`,
    `- Timestamp: ${res.analysis_timestamp}`,
    `- Model: ${res.model_name} | Prompt Version: ${res.prompt_version}`,
    `- Confidence: ${res.confidence_level.toUpperCase()} | Data Coverage: ${Math.round(res.data_coverage * 100)}%`,
    '',
    `## Executive Summary`,
    res.executive_summary.company_overview,
    '',
    `- **Historical Performance:** ${res.executive_summary.historical_performance_summary}`,
    `- **Financial Position:** ${res.executive_summary.current_financial_position}`,
    `- **Volatility Assessment:** ${res.executive_summary.volatility_assessment}`,
    '',
    `## Scenarios (Non-Predictive)`,
    `- **Bullish Short-Term:** ${res.bullish_scenario.short_term_outlook}`,
    `- **Base Short-Term:** ${res.base_scenario.short_term_outlook}`,
    `- **Bearish Short-Term:** ${res.bearish_scenario.short_term_outlook}`,
    '',
    `## Potential Losses`,
    `- **Observed Historical:** ${res.potential_losses.observed_historical_losses}`,
    `- **Hypothetical Estimates:** ${res.potential_losses.hypothetical_tail_estimates}`,
    '',
    `## Disclaimer`,
    res.disclaimer,
  ].join('\n');
}

export function AiStockIntelligencePage() {
  const { addToast } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSymbol = (searchParams.get('symbol') || 'RELIANCE').toUpperCase();
  const [selectedSymbol, setSelectedSymbol] = React.useState(urlSymbol);
  const [period, setPeriod] = React.useState('3M');
  const [resultsBySymbol, setResultsBySymbol] = React.useState<
    Record<string, StockIntelligenceResponse>
  >({});

  React.useEffect(() => {
    setSelectedSymbol(urlSymbol);
  }, [urlSymbol]);

  const stock = SAMPLE_STOCKS.find((s) => s.symbol === selectedSymbol) || SAMPLE_STOCKS[1];
  const { data: quantResp, isLoading: quantLoading } = useStockBackendAnalytics(
    stock.symbol,
    stock.exchange,
    period
  );
  const { data: eventsResp } = useGlobalEventsFeed();
  const generateStockAi = useGenerateAiStockAnalysis();
  const { data: usageData } = useAiUsage();

  const quant = quantResp?.data;
  const quantOk = Boolean(quant?.available);
  const aiResult = resultsBySymbol[stock.symbol];

  const mapEvents: RegionPin[] = React.useMemo(
    () =>
      (eventsResp?.items ?? [])
        .filter((e) => e.latitude != null && e.longitude != null)
        .map((e, idx) => ({
          id: `${e.title}-${idx}`,
          name: e.title,
          country: e.country,
          region: e.region,
          location: e.location,
          latitude: Number(e.latitude),
          longitude: Number(e.longitude),
          category:
            e.event_type === 'climate'
              ? 'climate'
              : e.event_type === 'political' || e.event_type === 'regulatory'
                ? 'political'
                : 'geopolitical',
          level: e.severity as RiskLevel,
          summary: e.summary,
          sourceName: e.source_name,
          sourceUrl: e.source_url,
          timestamp: e.event_timestamp,
          verificationStatus: e.detailed_verification_status,
          evidenceNote: e.evidence_note,
        })),
    [eventsResp?.items]
  );

  const handleGenerateAnalysis = async () => {
    try {
      const result = await generateStockAi.mutateAsync({
        symbol: stock.symbol,
        exchange: stock.exchange,
        period,
      });
      setResultsBySymbol((prev) => ({ ...prev, [stock.symbol]: result }));
      addToast({
        title: `AI Intelligence Ready (${stock.symbol})`,
        description: result.cached
          ? 'Served validated cached analysis.'
          : `Generated via ${result.model_name}.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'AI Synthesis Unavailable',
        description: err instanceof Error ? err.message : 'Unable to reach OpenAI backend endpoint.',
        variant: 'error',
      });
    }
  };

  const aiErrObj = generateStockAi.error;
  const aiQuotaExhausted =
    aiErrObj instanceof ApiClientError && aiErrObj.code === 'AI_PROVIDER_QUOTA_EXHAUSTED';

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Stock Intelligence"
        description="Evidence-backed equity intelligence separating verified quantitative metrics, retrieved news, and scenario analysis."
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={aiResult ? 'positive' : 'primary'}>
              {aiResult
                ? `${aiResult.model_name} • ${aiResult.confidence_level.toUpperCase()} Confidence`
                : 'Quantitative Baseline Active'}
            </Badge>
            {quant?.risk_score?.classification && (
              <RiskBadge
                level={
                  (quant.risk_score.band_key as RiskLevel) || stock.riskLevel
                }
                customLabel={quant.risk_score.classification}
              />
            )}
            {usageData && (
              <Badge variant="neutral">
                Quota: {usageData.remaining_daily_tokens.toLocaleString()} tokens left
              </Badge>
            )}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {aiResult && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTextFile(
                      `${stock.symbol}-ai-intelligence.md`,
                      buildMarkdownReport(aiResult),
                      'text/markdown'
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Export MD
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTextFile(
                      `${stock.symbol}-ai-intelligence.json`,
                      JSON.stringify(aiResult, null, 2),
                      'application/json'
                    )
                  }
                >
                  Export JSON
                </Button>
              </>
            )}
            <Button
              type="button"
              size="sm"
              isLoading={generateStockAi.isPending}
              onClick={() => void handleGenerateAnalysis()}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              {aiResult ? 'Refresh AI Stock Analysis' : 'Generate AI Stock Analysis'}
            </Button>
          </div>
        }
      />

      {/* Company Switcher */}
      <FilterBar>
        <span className="text-xs font-semibold text-[#64748B]">Active Security:</span>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_STOCKS.map((s) => (
            <button
              key={s.symbol}
              type="button"
              onClick={() => {
                setSelectedSymbol(s.symbol);
                setSearchParams({ symbol: s.symbol });
              }}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                s.symbol === stock.symbol
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#F7F9FC] text-[#172033] border-[#E5EAF1] hover:border-[#CBD5E1]'
              }`}
            >
              {s.symbol}.{s.exchange}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Horizon:</span>
          <SelectDropdown
            ariaLabel="Analysis window"
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { label: '1 Month', value: '1M' },
              { label: '3 Months', value: '3M' },
              { label: '6 Months', value: '6M' },
              { label: '1 Year', value: '1Y' },
            ]}
          />
        </div>
      </FilterBar>

      {generateStockAi.isError && (
        <ErrorState
          title={
            aiQuotaExhausted
              ? 'OpenAI API quota exhausted — quantitative metrics remain active below'
              : 'AI synthesis unavailable — quantitative metrics remain active below'
          }
          message={
            aiErrObj instanceof Error
              ? aiErrObj.message
              : 'AI service could not complete analysis.'
          }
          onRetry={
            aiErrObj instanceof ApiClientError && !aiErrObj.retryable
              ? undefined
              : () => void handleGenerateAnalysis()
          }
        />
      )}

      {generateStockAi.isPending && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2563EB]">
              Retrieving quantitative risk metrics, news feeds, and requesting structured AI research...
            </span>
            <Badge variant="primary">{stock.symbol} ({period})</Badge>
          </div>
          <LoadingState variant="panel" />
        </Card>
      )}

      {/* Main 12-Col Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* AI Executive Summary Hero */}
          {quantLoading ? (
            <LoadingState variant="panel" />
          ) : (
            <AiInsightCard
              variant="hero"
              badgeLabel={
                aiResult
                  ? `${aiResult.model_name} • ${aiResult.cached ? 'Cached' : 'Live'}`
                  : quantOk
                    ? 'Quantitative Context Loaded'
                    : 'Live Market Data Unavailable'
              }
              title={`AI Executive Summary — ${aiResult?.company ?? stock.name} (${stock.symbol}.${stock.exchange})`}
              subtitle={
                quantOk && quant?.latest_price != null
                  ? `Latest Price: ${formatCurrency(quant.latest_price, (quant.currency as CurrencyCode) || stock.currency)} • Source: ${quant.freshness.provider_name}`
                  : 'Live market quote unavailable'
              }
              summary={
                aiResult
                  ? `${aiResult.executive_summary.company_overview} ${aiResult.executive_summary.current_financial_position} ${aiResult.executive_summary.volatility_assessment}`
                  : quantOk
                    ? `${stock.name} Quantitative Snapshot (${period}): Return ${formatSignedPercent(quant?.performance?.total_return_percent ?? 0)}, Annualized Volatility ${quant?.volatility?.annualized_volatility_percent?.toFixed(2) ?? '—'}%, Max Drawdown ${quant?.drawdown?.max_drawdown_percent?.toFixed(2) ?? '—'}%. Click "Generate AI Stock Analysis" above when OpenAI API billing is active.`
                    : `Live market bars could not be loaded for ${stock.symbol}.${stock.exchange}.`
              }
              facts={
                aiResult
                  ? [
                      ...aiResult.executive_summary.positive_factors.slice(0, 2).map((f) => `+ ${f}`),
                      ...aiResult.executive_summary.main_risks.slice(0, 2).map((r) => `! ${r}`),
                    ]
                  : quantOk
                    ? [
                        `Composite Risk Score: ${quant?.risk_score?.score ?? '—'}/100 (${quant?.risk_score?.classification ?? 'N/A'})`,
                        `Sharpe Ratio: ${quant?.sharpe?.sharpe_ratio ?? '—'} | CAGR: ${quant?.performance?.cagr_percent?.toFixed(2) ?? '—'}%`,
                        `Primary Sector: ${stock.sector} (${stock.country})`,
                        `Observations: ${quant?.bars?.length ?? 0} verified sessions`,
                      ]
                    : undefined
              }
              uncertaintyNote={
                aiResult
                  ? `${aiResult.executive_summary.uncertainties.join(' ')} ${aiResult.disclaimer}`
                  : 'Quantitative calculations run deterministically on backend OHLCV bars; AI narrative requires active OpenAI API quota.'
              }
            />
          )}

          {/* Bullish / Base / Bearish Evidence-Based Scenarios */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-t-4 border-t-[#16A34A] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#16A34A] uppercase">Bullish Scenario</span>
                <TrendingUp className="h-4 w-4 text-[#16A34A]" />
              </div>
              <p className="text-xs font-semibold text-[#172033]">
                {aiResult
                  ? aiResult.bullish_scenario.short_term_outlook
                  : 'Run AI Stock Analysis for evidence-based bullish assumptions.'}
              </p>
              {aiResult && (
                <ul className="space-y-1 text-[11px] text-[#64748B] list-disc pl-4">
                  {aiResult.bullish_scenario.assumptions.slice(0, 2).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="border-t-4 border-t-[#2563EB] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#2563EB] uppercase">Base Scenario</span>
                <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="text-xs font-semibold text-[#172033]">
                {aiResult
                  ? aiResult.base_scenario.short_term_outlook
                  : 'Run AI Stock Analysis for steady-state baseline drivers.'}
              </p>
              {aiResult && (
                <ul className="space-y-1 text-[11px] text-[#64748B] list-disc pl-4">
                  {aiResult.base_scenario.assumptions.slice(0, 2).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="border-t-4 border-t-[#DC2626] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#DC2626] uppercase">Bearish Scenario</span>
                <TrendingDown className="h-4 w-4 text-[#DC2626]" />
              </div>
              <p className="text-xs font-semibold text-[#172033]">
                {aiResult
                  ? aiResult.bearish_scenario.short_term_outlook
                  : 'Run AI Stock Analysis for downside risk scenarios.'}
              </p>
              {aiResult && (
                <ul className="space-y-1 text-[11px] text-[#64748B] list-disc pl-4">
                  {aiResult.bearish_scenario.main_risks.slice(0, 2).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Historical Intelligence + News Sentiment */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="space-y-3">
              <SectionHeader
                title="Historical Performance Intelligence"
                subtitle="Computed return distribution & stability attribution"
              />
              {quantOk && quant?.drawdown && quant?.volatility ? (
                <>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {aiResult ? (
                      aiResult.historical_performance.narrative
                    ) : (
                      <>
                        Over the {period} window, {stock.symbol} recorded a peak-to-trough drawdown of{' '}
                        <strong className="text-[#DC2626]">
                          {quant.drawdown.max_drawdown_percent.toFixed(2)}%
                        </strong>{' '}
                        with annualized volatility of{' '}
                        <strong>{quant.volatility.annualized_volatility_percent.toFixed(2)}%</strong>{' '}
                        (Sharpe {quant.sharpe?.sharpe_ratio ?? '—'}).
                      </>
                    )}
                  </p>
                  <ProgressBar
                    label="Data Coverage"
                    value={Math.round((quant.freshness.data_coverage || 1) * 100)}
                    valueLabel={`${Math.round((quant.freshness.data_coverage || 1) * 100)}%`}
                    tone="positive"
                  />
                </>
              ) : (
                <EmptyState title="Live market data unavailable" description="Historical bars unavailable from provider." />
              )}
              {aiResult && (
                <details className="rounded-[8px] border border-[#E5EAF1] bg-[#F7F9FC] p-2.5 text-xs">
                  <summary className="flex items-center justify-between cursor-pointer font-semibold text-[#172033]">
                    Expand Volatility & Drawdown Attribution
                    <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
                  </summary>
                  <div className="mt-2 space-y-1.5 text-[11px] text-[#475569]">
                    <p><strong>Volatility Shifts:</strong> {aiResult.historical_performance.volatility_changes}</p>
                    <p><strong>Drawdown & Recovery:</strong> {aiResult.historical_performance.drawdown_and_recovery}</p>
                    <p><strong>Benchmark Comparison:</strong> {aiResult.historical_performance.benchmark_comparison}</p>
                  </div>
                </details>
              )}
            </Card>

            <Card className="space-y-3">
              <SectionHeader
                title="News Sentiment & Financial Impact"
                subtitle="Separated sentiment vs operational impact"
              />
              {aiResult && aiResult.news_analysis.length > 0 ? (
                <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {aiResult.news_analysis.map((item, idx) => (
                    <details
                      key={`${item.headline}-${idx}`}
                      className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-2.5 text-xs"
                    >
                      <summary className="cursor-pointer font-semibold text-[#172033] flex items-center justify-between gap-2">
                        <span className="truncate">{item.headline}</span>
                        <Badge
                          variant={
                            item.sentiment === 'positive'
                              ? 'positive'
                              : item.sentiment === 'negative'
                                ? 'negative'
                                : 'neutral'
                          }
                        >
                          {item.sentiment}
                        </Badge>
                      </summary>
                      <div className="mt-2 space-y-1 text-[11px] text-[#475569]">
                        <p><strong>Impact:</strong> {item.potential_impact} — {item.why_it_matters}</p>
                        <p><strong>Metrics:</strong> {item.affected_financial_metrics}</p>
                        <p><strong>Contradictory Evidence:</strong> {item.contradictory_evidence}</p>
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="AI news impact analysis not yet generated"
                  description="Click Generate AI Stock Analysis above once OpenAI credits are active to synthesize retrieved news impacts."
                />
              )}
            </Card>
          </div>

          {/* Interactive Geographic Map of Live Global Risk Events */}
          <Card className="space-y-4">
            <SectionHeader
              title="Global Political, Geopolitical & Climate Event Map"
              subtitle="Real geo-tagged news & environmental hazards (zero fabricated markers)"
            />
            <WorldRiskMap events={mapEvents} heightClass="h-[300px]" />
          </Card>

          {/* Quantitative Risk Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard
              title="Annualized Return"
              value={quantOk && quant?.performance ? `${quant.performance.cagr_percent.toFixed(2)}%` : 'Unavailable'}
              subtitle="CAGR over window"
            />
            <MetricCard
              title="Volatility (Ann.)"
              value={quantOk && quant?.volatility ? `${quant.volatility.annualized_volatility_percent.toFixed(2)}%` : 'Unavailable'}
              deltaType="negative"
              subtitle="252d convention"
            />
            <MetricCard
              title="Max Drawdown"
              value={quantOk && quant?.drawdown ? `${quant.drawdown.max_drawdown_percent.toFixed(2)}%` : 'Unavailable'}
              deltaType="negative"
              subtitle="Historical Peak-Trough"
            />
            <MetricCard
              title="Composite Score"
              value={
                quantOk && quant?.risk_score?.score != null
                  ? `${Math.round(quant.risk_score.score)}/100`
                  : 'Unavailable'
              }
              subtitle={quant?.risk_score?.classification || 'Quantitative Risk'}
            />
          </div>

          {aiResult && (
            <Card className="space-y-3">
              <SectionHeader
                title="Potential Loss Breakdown"
                subtitle="Observed historical drawdowns vs hypothetical VaR/ES tail estimates"
                action={
                  <Button type="button" size="sm" variant="outline" onClick={() => void handleGenerateAnalysis()}>
                    <RefreshCw className="h-3 w-3 mr-1" /> Re-run
                  </Button>
                }
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 space-y-1.5">
                  <p className="font-semibold text-[#172033]">Observed Historical Losses</p>
                  <p className="text-[#475569] leading-relaxed">{aiResult.potential_losses.observed_historical_losses}</p>
                </div>
                <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 space-y-1.5">
                  <p className="font-semibold text-[#172033]">Hypothetical Tail Estimates (VaR / ES)</p>
                  <p className="text-[#475569] leading-relaxed">{aiResult.potential_losses.hypothetical_tail_estimates}</p>
                </div>
              </div>
              <p className="text-[11px] text-[#64748B]">
                <strong>Distinction Note:</strong> {aiResult.potential_losses.distinction_note}
              </p>
            </Card>
          )}
        </div>

        {/* Right Sticky Ask AI Panel */}
        <div className="xl:col-span-4 xl:sticky xl:top-20">
          <AiResearchChatPanel
            subjectLabel={`${stock.name} (${stock.symbol})`}
            symbol={stock.symbol}
            exchange={stock.exchange}
            suggestedPrompts={[
              `Why did ${stock.symbol} move recently and what are its main risks?`,
              `Is ${stock.symbol} historically volatile and what is its financial health?`,
              `How could current geopolitical or political events affect ${stock.symbol}?`,
            ]}
            initialMessages={[
              {
                id: 'init-1',
                role: 'assistant',
                content: `Ready to analyze ${stock.name} (${stock.symbol}). Select a prompt above or ask a question about volatility, fundamentals, bearish scenarios, or global events.`,
                timestamp: 'Now',
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
