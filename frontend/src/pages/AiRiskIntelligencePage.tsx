import * as React from 'react';
import { Sparkles } from 'lucide-react';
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
  useGenerateDomainAiInsight,
  type DomainAiEndpoint,
  type DomainInsightResponse,
} from '@/hooks/useRiskVisionApi';

const DOMAIN_BRIEFS: Record<
  string,
  { score: number; summary: string; facts: string[]; endpoint: DomainAiEndpoint; payload: Record<string, unknown> }
> = {
  composite: {
    score: 42,
    summary:
      'Overall risk baseline across Indian and US large-cap exposures. Click "Generate AI Risk Analysis" to run live OpenAI cross-domain synthesis over macro indicators and news.',
    facts: [
      'Macro & Market Baseline Loaded',
      'Geopolitical Maritime Monitor Active',
      'Credit Solvency & Liquidity Feeds Ready',
      'Climate Physical vs Transition Separation Active',
    ],
    endpoint: 'market',
    payload: { region: 'GLOBAL' },
  },
  geopolitical: {
    score: 68,
    summary:
      'Geopolitical transmission vectors across trade, maritime corridors, energy routes, and export licensing.',
    facts: ['Red Sea & Strait maritime logistics monitor', 'Supply-chain & commodity exposure'],
    endpoint: 'geopolitical',
    payload: {},
  },
  political: {
    score: 46,
    summary:
      'Policy, taxation, regulatory, and election developments retrieved from backend sovereign risk indicators.',
    facts: ['Tax & regulatory review monitor', 'Sovereign policy transmission'],
    endpoint: 'political',
    payload: {},
  },
  climate: {
    score: 49,
    summary:
      'Physical climate hazards (floods, heatwaves, water scarcity) separated from transition compliance & carbon policy risk.',
    facts: ['Physical hazard monitor', 'Carbon & transition policy monitor'],
    endpoint: 'climate',
    payload: {},
  },
  macro: {
    score: 44,
    summary:
      'Central bank policy stance, CPI trajectory, and currency volatility retrieved from backend macro feeds.',
    facts: ['RBI & Fed policy indicators', 'Inflation & FX stability monitor'],
    endpoint: 'market',
    payload: { region: 'IN & US' },
  },
};

export function AiRiskIntelligencePage() {
  const [domain, setDomain] = React.useState('composite');
  const [aiByDomain, setAiByDomain] = React.useState<Record<string, DomainInsightResponse>>({});
  const domainMutation = useGenerateDomainAiInsight();

  const active = DOMAIN_BRIEFS[domain] ?? DOMAIN_BRIEFS.composite;
  const live = aiByDomain[domain];

  const handleRunDomainAi = async () => {
    const res = await domainMutation.mutateAsync({
      endpoint: active.endpoint,
      payload: active.payload,
    });
    setAiByDomain((prev) => ({ ...prev, [domain]: res }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Risk Intelligence"
        description="Cross-domain risk synthesis powered by grounded financial analytics and global event retrieval."
        badge={
          <Badge variant={live ? 'positive' : 'primary'}>
            {live ? `${live.model_name} • ${live.insight.confidence_level.toUpperCase()}` : 'OpenAI Engine Ready'}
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
          title="AI domain analysis failed"
          message={
            domainMutation.error instanceof Error
              ? domainMutation.error.message
              : 'OpenAI risk synthesis unavailable.'
          }
          onRetry={() => void handleRunDomainAi()}
        />
      )}

      {domainMutation.isPending && <LoadingState variant="panel" />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          <AiInsightCard
            variant="hero"
            badgeLabel={live ? `${live.model_name} (${live.insight.confidence_level})` : 'Baseline Monitor'}
            title={`AI ${domain.charAt(0).toUpperCase() + domain.slice(1)} Risk Briefing`}
            subtitle={live ? live.subject : 'Grounded multi-factor risk interpretation'}
            summary={
              live
                ? `${live.insight.executive_summary} ${live.insight.analytical_interpretation}`
                : active.summary
            }
            facts={live ? live.insight.factual_observations : active.facts}
            uncertaintyNote={
              live
                ? `${live.insight.uncertainty_disclosure} ${live.disclaimer}`
                : 'Click "Generate AI Risk Briefing" above to synthesize live retrieved news, events, and macro records.'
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
              <SectionHeader title="Domain Risk Index" subtitle="Composite severity score" />
              <RiskScoreIndicator score={active.score} size="lg" />
            </Card>

            <Card className="space-y-3">
              <SectionHeader title="Supporting Evidence Citations" subtitle="Retrieved source attribution" />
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
