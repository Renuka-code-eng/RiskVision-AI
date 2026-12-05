import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  ProgressBar,
  RiskBadge,
  RiskScoreIndicator,
  SectionHeader,
  SelectDropdown,
} from '@/components/common';
import { AiInsightCard, AiResearchChatPanel, SourceCitationCard } from '@/components/ai';
import { WorldRiskMap } from '@/components/charts';
import { SAMPLE_STOCKS } from '@/data/mockMarketData';
import { useAppContext } from '@/contexts/AppContext';
import {
  useAiUsage,
  useGenerateAiStockAnalysis,
  type StockIntelligenceResponse,
} from '@/hooks/useRiskVisionApi';
import { formatCurrency, formatSignedPercent } from '@/utils/format';

const SENTIMENT_SERIES = [
  { month: 'Jul', positive: 62, negative: 18 },
  { month: 'Aug', positive: 58, negative: 24 },
  { month: 'Sep', positive: 66, negative: 19 },
  { month: 'Oct', positive: 61, negative: 28 },
  { month: 'Nov', positive: 70, negative: 16 },
  { month: 'Dec', positive: 68, negative: 18 },
];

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
  const initialSym = searchParams.get('symbol') || 'RELIANCE';
  const [selectedSymbol, setSelectedSymbol] = React.useState(initialSym);
  const [period, setPeriod] = React.useState('3M');
  const [resultsBySymbol, setResultsBySymbol] = React.useState<
    Record<string, StockIntelligenceResponse>
  >({});

  const stock = SAMPLE_STOCKS.find((s) => s.symbol === selectedSymbol) || SAMPLE_STOCKS[1];
  const generateStockAi = useGenerateAiStockAnalysis();
  const { data: usageData } = useAiUsage();
  const aiResult = resultsBySymbol[stock.symbol];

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
          : `Generated via ${result.model_name} with ${result.source_citations.length} verified sources.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'AI Generation Failed',
        description: err instanceof Error ? err.message : 'Unable to reach OpenAI backend endpoint.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Stock Intelligence"
        description="Evidence-backed equity intelligence separating verified quantitative metrics, retrieved news citations, and scenario analysis."
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={aiResult ? 'positive' : 'primary'}>
              {aiResult ? `${aiResult.model_name} • ${aiResult.confidence_level.toUpperCase()} Confidence` : 'OpenAI GPT Ready'}
            </Badge>
            <RiskBadge level={stock.riskLevel} />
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
              {s.symbol} ({formatSignedPercent(s.changePct)})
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
          title="OpenAI analysis request failed — quantitative metrics remain available below"
          message={
            generateStockAi.error instanceof Error
              ? generateStockAi.error.message
              : 'OpenAI API call failed. Quantitative engine metrics remain displayed.'
          }
          onRetry={() => void handleGenerateAnalysis()}
        />
      )}

      {generateStockAi.isPending && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2563EB]">
              Retrieving quantitative risk metrics, news feeds, and generating validated OpenAI research...
            </span>
            <Badge variant="primary">{stock.symbol} ({period})</Badge>
          </div>
          <LoadingState variant="panel" />
        </Card>
      )}

      {/* Main 12-Col Split Layout matching Gemini Screen 3 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* AI Executive Summary Hero */}
          <AiInsightCard
            variant="hero"
            badgeLabel={
              aiResult
                ? `${aiResult.model_name} • ${aiResult.cached ? 'Cached' : 'Live'} • Coverage ${Math.round(aiResult.data_coverage * 100)}%`
                : 'Quantitative Baseline (Click Generate for OpenAI)'
            }
            title={`AI Executive Summary — ${aiResult?.company ?? stock.name} (${stock.symbol}.${stock.exchange})`}
            subtitle={`Current Price: ${formatCurrency(stock.price, stock.currency)} • Stability: ${stock.stabilityClass}`}
            summary={
              aiResult
                ? `${aiResult.executive_summary.company_overview} ${aiResult.executive_summary.current_financial_position} ${aiResult.executive_summary.volatility_assessment}`
                : `${stock.name} exhibits a composite risk score of ${stock.riskScore}/100 (${stock.riskLevel}) with annualized volatility of ${stock.volatilityAnnualized}% and a 1Y beta of ${stock.beta}. Click "Generate AI Stock Analysis" above to run live OpenAI ChatGPT synthesis over backend-retrieved analytics, macro data, and verified news.`
            }
            facts={
              aiResult
                ? [
                    ...aiResult.executive_summary.positive_factors.slice(0, 2).map((f) => `+ ${f}`),
                    ...aiResult.executive_summary.main_risks.slice(0, 2).map((r) => `! ${r}`),
                  ]
                : [
                    `P/E Multiple: ${stock.peRatio}x | P/B: ${stock.pbRatio}x`,
                    `Sharpe Ratio: ${stock.sharpeRatio} | Max Drawdown: ${stock.maxDrawdownPct}%`,
                    `Primary Sector: ${stock.sector} (${stock.country})`,
                    `Market Cap: ${stock.marketCap} | Div Yield: ${stock.dividendYield}%`,
                  ]
            }
            uncertaintyNote={
              aiResult
                ? `${aiResult.executive_summary.uncertainties.join(' ')} ${aiResult.disclaimer}`
                : 'Informational research baseline. Click "Generate AI Stock Analysis" to synthesize verified external news, geopolitical, and climate evidence via OpenAI.'
            }
          />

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
                  : 'Run AI Analysis for evidence-based bullish drivers (no fabricated price targets).'}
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
                  : 'Steady-state baseline assuming consensus operating stability and unchanged rates.'}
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
                  : 'Downside risk transmission from corridor friction, margin squeeze, or volatility spikes.'}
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
                subtitle="Return distribution & stability attribution"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {aiResult ? (
                  aiResult.historical_performance.narrative
                ) : (
                  <>
                    Over the trailing observation window, {stock.symbol} recorded a peak-to-trough
                    drawdown of <strong className="text-[#DC2626]">{stock.maxDrawdownPct}%</strong> with
                    annualized volatility of <strong>{stock.volatilityAnnualized}%</strong> (Sharpe{' '}
                    {stock.sharpeRatio}).
                  </>
                )}
              </p>
              {aiResult && (
                <details className="rounded-[8px] border border-[#E5EAF1] bg-[#F7F9FC] p-2.5 text-xs">
                  <summary className="flex items-center justify-between cursor-pointer font-semibold text-[#172033]">
                    Expand Drawdown, Volatility & Benchmark Attribution
                    <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
                  </summary>
                  <div className="mt-2 space-y-1.5 text-[11px] text-[#475569]">
                    <p><strong>Volatility Shifts:</strong> {aiResult.historical_performance.volatility_changes}</p>
                    <p><strong>Drawdown & Recovery:</strong> {aiResult.historical_performance.drawdown_and_recovery}</p>
                    <p><strong>Benchmark Comparison:</strong> {aiResult.historical_performance.benchmark_comparison}</p>
                  </div>
                </details>
              )}
              <ProgressBar label="Trend Consistency" value={72} valueLabel="72 / 100" tone="positive" />
              <ProgressBar label="Drawdown Recovery Speed" value={64} valueLabel="64 / 100" tone="primary" />
            </Card>

            <Card className="space-y-3">
              <SectionHeader
                title="News Sentiment & Financial Impact"
                subtitle="Separated sentiment vs fundamental impact"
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
                        <p><strong>Operations / Metrics:</strong> {item.affected_operations} | {item.affected_financial_metrics}</p>
                        <p><strong>Contradictory Evidence:</strong> {item.contradictory_evidence}</p>
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <div className="h-[150px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={SENTIMENT_SERIES}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={32} />
                      <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5EAF1', fontSize: '12px' }} />
                      <Area type="monotone" dataKey="positive" name="Positive %" stroke="#16A34A" fill="#16A34A" fillOpacity={0.14} />
                      <Area type="monotone" dataKey="negative" name="Negative %" stroke="#DC2626" fill="#DC2626" fillOpacity={0.12} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Political / Geopolitical / Climate Risk */}
          <Card className="space-y-4">
            <SectionHeader
              title="Political, Geopolitical & Climate Risk Exposure"
              subtitle="External macro & environmental risk dimensions (physical vs transition separated)"
            />
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-7">
                <WorldRiskMap selectedRegionId="in" />
              </div>
              <div className="md:col-span-5 grid grid-cols-3 md:grid-cols-1 gap-3">
                <div className="flex items-center justify-between rounded-[10px] border border-[#E5EAF1] p-3">
                  <div>
                    <p className="text-xs font-semibold text-[#172033]">Political Risk</p>
                    <p className="text-[11px] text-[#64748B]">
                      {aiResult ? aiResult.political_risk.evidence_status : 'Tax & Regulatory'}
                    </p>
                  </div>
                  <RiskScoreIndicator score={34} size="sm" />
                </div>
                <div className="flex items-center justify-between rounded-[10px] border border-[#E5EAF1] p-3">
                  <div>
                    <p className="text-xs font-semibold text-[#172033]">Geopolitical</p>
                    <p className="text-[11px] text-[#64748B]">
                      {aiResult ? aiResult.geopolitical_risk.evidence_status : 'Trade & Freight'}
                    </p>
                  </div>
                  <RiskScoreIndicator score={52} size="sm" />
                </div>
                <div className="flex items-center justify-between rounded-[10px] border border-[#E5EAF1] p-3">
                  <div>
                    <p className="text-xs font-semibold text-[#172033]">Climate Risk</p>
                    <p className="text-[11px] text-[#64748B]">
                      {aiResult ? aiResult.climate_risk.evidence_status : 'Physical & Transition'}
                    </p>
                  </div>
                  <RiskScoreIndicator score={46} size="sm" />
                </div>
              </div>
            </div>

            {aiResult && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <details className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs">
                  <summary className="cursor-pointer font-semibold text-[#172033]">Political Details</summary>
                  <p className="mt-2 text-[11px] text-[#475569]">{aiResult.political_risk.summary}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]"><strong>Exposure:</strong> {aiResult.political_risk.company_exposure}</p>
                </details>
                <details className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs">
                  <summary className="cursor-pointer font-semibold text-[#172033]">Geopolitical Details</summary>
                  <p className="mt-2 text-[11px] text-[#475569]">{aiResult.geopolitical_risk.summary}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]"><strong>Exposure:</strong> {aiResult.geopolitical_risk.company_exposure}</p>
                </details>
                <details className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs">
                  <summary className="cursor-pointer font-semibold text-[#172033]">Climate (Physical vs Transition)</summary>
                  <p className="mt-2 text-[11px] text-[#475569]"><strong>Physical:</strong> {aiResult.climate_risk.physical_risks}</p>
                  <p className="mt-1 text-[11px] text-[#475569]"><strong>Transition:</strong> {aiResult.climate_risk.transition_risks}</p>
                </details>
              </div>
            )}
          </Card>

          {/* Financial Health & Potential Loss Analysis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard title="Financial Health" value={`${stock.roe}% ROE`} deltaType="positive" subtitle={`D/E: ${stock.debtToEquity}`} />
            <MetricCard title="Volatility (Ann.)" value={`${stock.volatilityAnnualized}%`} deltaType="negative" subtitle={`Beta: ${stock.beta}`} />
            <MetricCard title="Max Drawdown" value={`${stock.maxDrawdownPct}%`} deltaType="negative" subtitle="Historical Peak-Trough" />
            <MetricCard
              title="Confidence / Coverage"
              value={aiResult ? aiResult.confidence_level.toUpperCase() : `${stock.riskScore}/100`}
              subtitle={aiResult ? `${Math.round(aiResult.data_coverage * 100)}% context coverage` : stock.stabilityClass}
            />
          </div>

          {aiResult && (
            <Card className="space-y-3">
              <SectionHeader
                title="Financial Health & Potential Loss Breakdown"
                subtitle="Clearly distinguishing observed historical losses vs hypothetical VaR/ES estimates"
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

          {/* Final Stock Assessment & Source Citations */}
          <Card className="space-y-4">
            <SectionHeader
              title="Verified Source Citations & Limitations"
              subtitle="Attached strictly from backend-retrieved analytics, news, and event records"
              action={<ShieldAlert className="h-4 w-4 text-[#2563EB]" />}
            />
            {aiResult ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiResult.source_citations.map((c, idx) => (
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
                <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs text-[#475569] space-y-1">
                  <p className="font-semibold text-[#172033]">Disclosed Limitations & Key Watchpoints</p>
                  <p><strong>Watchpoints:</strong> {aiResult.key_watchpoints.join(' • ')}</p>
                  <p><strong>Limitations:</strong> {aiResult.limitations.join(' • ')}</p>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SourceCitationCard
                  title={`${stock.name} Quantitative Analytics Baseline`}
                  sourceType="calculation"
                  publisher="RiskVision Quantitative Engine"
                  timestamp="Current Session"
                />
                <SourceCitationCard
                  title="Run AI Stock Analysis to attach live retrieved citations"
                  sourceType="pending"
                  publisher="Backend RAG Pipeline"
                  timestamp="On Demand"
                />
              </div>
            )}
          </Card>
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
