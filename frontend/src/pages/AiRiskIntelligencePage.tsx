import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  RiskScoreIndicator,
  SectionHeader,
  Tabs,
} from '@/components/common';
import { AiInsightCard, AiResearchChatPanel, SourceCitationCard } from '@/components/ai';
import {
  useCountryRiskFeed,
  useGenerateDomainAiInsight,
  useMacroIndicatorsFeed,
  type DomainAiEndpoint,
  type DomainInsightResponse,
} from '@/hooks/useRiskVisionApi';

const DOMAIN_META: Record<
  string,
  { title: string; summary: string; endpoint: DomainAiEndpoint; payload: Record<string, unknown> }
> = {
  composite: {
    title: 'Composite Market Baseline Monitor',
    summary:
      'Monitors backend quantitative risk metrics, live World Bank macroeconomic releases, and verified global event feeds. All figures below reflect live provider observations.',
    endpoint: 'market',
    payload: { region: 'GLOBAL' },
  },
  geopolitical: {
    title: 'Geopolitical Risk Baseline Monitor',
    summary:
      'Tracks active international security, corridor, and tariff news events extracted from configured RSS/news sources with explicit geographic mapping.',
    endpoint: 'geopolitical',
    payload: {},
  },
  political: {
    title: 'Political & Policy Baseline Monitor',
    summary:
      'Monitors election, taxation, regulatory, and fiscal policy headlines retrieved from backend event providers.',
    endpoint: 'political',
    payload: {},
  },
  climate: {
    title: 'Climate & Environmental Baseline Monitor',
    summary:
      'Tracks live NASA EONET natural hazards and USGS seismic observations separated from transition compliance developments.',
    endpoint: 'climate',
    payload: {},
  },
  macro: {
    title: 'Macro & Policy Baseline Monitor',
    summary:
      'Monitors official World Bank CPI inflation and GDP growth observations alongside macroeconomic news coverage.',
    endpoint: 'market',
    payload: { region: 'IN & US' },
  },
};

export function AiRiskIntelligencePage() {
  const [domain, setDomain] = React.useState('composite');
  const [aiByDomain, setAiByDomain] = React.useState<Record<string, DomainInsightResponse>>({});
  const domainMutation = useGenerateDomainAiInsight();

  const { data: countryResp } = useCountryRiskFeed();
  const { data: macroResp } = useMacroIndicatorsFeed();

  const active = DOMAIN_META[domain] ?? DOMAIN_META.composite;
  const live = aiByDomain[domain];

  const liveBaselineFacts = React.useMemo(() => {
    const facts: string[] = [];
    const countries = countryResp?.items ?? [];
    const macro = macroResp?.items ?? [];
    if (macro.length > 0) {
      facts.push(
        ...macro.slice(0, 2).map((m) => `${m.name}: ${m.value}${m.unit} (${m.observation_date})`)
      );
    }
    if (countries.length > 0) {
      facts.push(
        ...countries
          .slice(0, 2)
          .map((c) => `${c.country_name} Event Index: ${c.composite_risk_score}/100 (${c.risk_level})`)
      );
    }
    if (facts.length === 0) {
      facts.push('Live macro/event provider feeds queried — no active signals cached yet.');
    }
    return facts;
  }, [countryResp?.items, macroResp?.items]);

  const domainScore = React.useMemo(() => {
    const countries = countryResp?.items ?? [];
    if (countries.length === 0) return null;
    if (domain === 'political') {
      const vals = countries.map((c) => c.political_risk_score).filter((v) => v > 0);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    }
    if (domain === 'climate') {
      const vals = countries.map((c) => c.climate_risk_score).filter((v) => v > 0);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    }
    if (domain === 'geopolitical') {
      const vals = countries.map((c) => c.geopolitical_risk_score).filter((v) => v > 0);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    }
    return Math.round(
      countries.reduce((a, b) => a + b.composite_risk_score, 0) / countries.length
    );
  }, [countryResp?.items, domain]);

  const handleRunDomainAi = async () => {
    try {
      const res = await domainMutation.mutateAsync({
        endpoint: active.endpoint,
        payload: active.payload,
      });
      setAiByDomain((prev) => ({ ...prev, [domain]: res }));
    } catch {
      // Handled visually via domainMutation.isError
    }
  };

  const errObj = domainMutation.error;
  const isQuotaError =
    errObj instanceof ApiClientError && errObj.code === 'AI_PROVIDER_QUOTA_EXHAUSTED';

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Risk Intelligence"
        description="Cross-domain risk synthesis powered by grounded financial analytics and global event retrieval."
        badge={
          <Badge variant={live ? 'positive' : 'primary'}>
            {live ? `${live.model_name} • ${live.insight.confidence_level.toUpperCase()}` : 'Baseline Monitor Active'}
          </Badge>
        }
        actions={
          <Button
            type="button"
            size="sm"
            isLoading={domainMutation.isPending}
            onClick={() => void handleRunDomainAi()}
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            {live ? 'Refresh AI Briefing' : 'Generate AI Risk Briefing'}
          </Button>
        }
      />

      <FilterBar>
        <Tabs
          activeId={domain}
          onChange={setDomain}
          items={[
            { id: 'composite', label: 'Composite Market' },
            { id: 'geopolitical', label: 'Geopolitical' },
            { id: 'political', label: 'Political' },
            { id: 'climate', label: 'Climate' },
            { id: 'macro', label: 'Macro & Policy' },
          ]}
        />
      </FilterBar>

      {domainMutation.isError && (
        <ErrorState
          title={isQuotaError ? 'OpenAI API Quota Exhausted' : 'AI domain analysis unavailable'}
          message={
            errObj instanceof Error
              ? errObj.message
              : 'OpenAI risk synthesis unavailable.'
          }
          onRetry={
            errObj instanceof ApiClientError && !errObj.retryable
              ? undefined
              : () => void handleRunDomainAi()
          }
        />
      )}

      {domainMutation.isPending && <LoadingState variant="panel" />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Standard high-contrast light card for Baseline Monitor when AI hasn't run, hero card when AI briefing is live */}
          <AiInsightCard
            variant={live ? 'hero' : 'standard'}
            badgeLabel={live ? `${live.model_name} (${live.insight.confidence_level})` : 'Baseline Monitor'}
            title={live ? `AI ${domain.charAt(0).toUpperCase() + domain.slice(1)} Risk Briefing` : active.title}
            subtitle={live ? live.subject : 'Live backend facts & event feeds (high-contrast readable summary)'}
            summary={
              live
                ? `${live.insight.executive_summary} ${live.insight.analytical_interpretation}`
                : active.summary
            }
            facts={live ? live.insight.factual_observations : liveBaselineFacts}
            uncertaintyNote={
              live
                ? `${live.insight.uncertainty_disclosure} ${live.disclaimer}`
                : 'Baseline Monitor displays observed backend metrics without AI narrative. Click "Generate AI Risk Briefing" when OpenAI API quota is active.'
            }
          />

          {live && (
            <Card className="space-y-3">
              <SectionHeader
                title="Supporting vs Contradictory Evidence & Watchpoints"
                subtitle="Separated fact vs analytical implications"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                <strong>Financial Implications:</strong> {live.insight.financial_implications}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                  <p className="font-semibold text-[#172033] mb-1">Supporting Evidence</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#475569]">
                    {live.insight.supporting_evidence.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                  <p className="font-semibold text-[#172033] mb-1">Gaps & Key Watchpoints</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#475569]">
                    {live.insight.contradictory_or_missing_evidence.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                    {live.insight.key_watchpoints.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="flex flex-col items-center justify-center gap-3 py-6">
              <SectionHeader title="Event-Derived Domain Score" subtitle="Observed feed severity" />
              {domainScore != null ? (
                <RiskScoreIndicator score={domainScore} size="lg" />
              ) : (
                <p className="text-xs text-[#64748B]">No live events scored in this domain yet.</p>
              )}
            </Card>

            <Card className="space-y-3">
              <SectionHeader title="Attached Feed Records" subtitle="Retrieved source attribution" />
              {live && live.source_citations.length > 0 ? (
                live.source_citations.slice(0, 4).map((c, idx) => (
                  <SourceCitationCard
                    key={`${c.title}-${idx}`}
                    title={c.title}
                    sourceType={c.source_type}
                    publisher={c.publisher}
                    timestamp={c.published_at || c.retrieved_at}
                    url={c.source_url || undefined}
                  />
                ))
              ) : (
                <p className="text-xs text-[#64748B]">
                  Run "Generate AI Risk Briefing" to inspect attached backend source metadata and URLs.
                </p>
              )}
            </Card>
          </div>
        </div>

        <div className="xl:col-span-4">
          <AiResearchChatPanel
            subjectLabel="Cross-Domain Risk"
            suggestedPrompts={[
              'Which holdings or sectors face geopolitical freight risk?',
              'Summarize top political and climate transition risks from recent feeds',
              'What macro indicators should analysts monitor this quarter?',
            ]}
            initialMessages={[
              {
                id: 'ai-risk-1',
                role: 'assistant',
                content:
                  'Ask about macro indicators, geopolitical transmission channels, climate risks, or company-level risk drivers.',
                timestamp: 'Now',
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
