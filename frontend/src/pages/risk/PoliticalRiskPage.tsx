import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  RiskBadge,
  Tabs,
} from '@/components/common';
import { useGlobalEventsFeed } from '@/hooks/useRiskVisionApi';

export function PoliticalRiskPage() {
  const [countryTab, setCountryTab] = React.useState('all');
  const { data, isLoading, isError, refetch } = useGlobalEventsFeed(undefined, countryTab);

  const politicalEvents = React.useMemo(
    () =>
      (data?.items ?? []).filter(
        (e) => e.event_type === 'political' || e.event_type === 'regulatory'
      ),
    [data?.items]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Political Risk"
        description="Government policy changes, regulatory reviews, fiscal updates, and evidence-backed sector exposure."
        badge={<Badge variant={data ? 'positive' : 'warning'}>Backend Event Feed Connected</Badge>}
      />

      <DataFreshnessBanner freshness={data?.freshness as Record<string, unknown>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard title="India Policy Stability" value="34 / 100" deltaType="positive" subtitle="Moderate-Low Uncertainty" />
        <MetricCard title="US Trade/Tariff Risk" value="52 / 100" deltaType="negative" subtitle="Elevated Review Cycle" />
        <MetricCard title="EU Regulatory Pace" value="44 / 100" subtitle="CBAM & Compliance" />
      </div>

      <FilterBar>
        <Tabs
          activeId={countryTab}
          onChange={setCountryTab}
          items={[
            { id: 'all', label: 'All Countries' },
            { id: 'India', label: 'India' },
            { id: 'United States', label: 'United States' },
          ]}
        />
      </FilterBar>

      {isError && (
        <ErrorState
          title="Unable to load political risk events"
          onRetry={() => void refetch()}
        />
      )}

      {isLoading ? (
        <LoadingState variant="cards" rows={2} />
      ) : politicalEvents.length === 0 ? (
        <EmptyState title="No political events for this country filter" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {politicalEvents.map((evt) => (
            <Card key={evt.title} className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="primary">{evt.country}</Badge>
                    <Badge variant="cyan" className="capitalize">
                      {evt.detailed_verification_status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <RiskBadge level={evt.severity} />
                </div>
                <h3 className="text-sm font-semibold text-[#172033]">{evt.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{evt.summary}</p>
                {evt.evidence_note && (
                  <p className="text-[11px] text-[#475569] bg-[#F7F9FC] rounded-[8px] p-2 border border-[#E5EAF1]">
                    <strong>Evidence:</strong> {evt.evidence_note}
                  </p>
                )}
              </div>
              <div className="space-y-2 border-t border-[#E5EAF1] pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {evt.affected_sectors.map((sec) => (
                    <Badge key={sec} variant="neutral">{sec}</Badge>
                  ))}
                  {evt.related_companies.map((comp) => (
                    <Badge key={comp} variant="primary">{comp}</Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>{evt.source_name}</span>
                  {evt.source_url && (
                    <a
                      href={evt.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
