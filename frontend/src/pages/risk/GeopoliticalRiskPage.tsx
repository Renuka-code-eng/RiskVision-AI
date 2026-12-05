import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  ProgressBar,
  RiskBadge,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { WorldRiskMap, type RegionPin } from '@/components/charts';
import { AiInsightCard } from '@/components/ai';
import { useCountryRiskFeed, useGlobalEventsFeed } from '@/hooks/useRiskVisionApi';
import type { RiskLevel } from '@/types';

interface CountryRiskRow {
  country_code: string;
  country_name: string;
  region: string;
  political_risk_score: number;
  geopolitical_risk_score: number;
  composite_risk_score: number;
  risk_level: RiskLevel;
}

export function GeopoliticalRiskPage() {
  const [selectedPin, setSelectedPin] = React.useState<RegionPin | null>(null);
  const { data: countryResp, isLoading, isError, refetch } = useCountryRiskFeed();
  const { data: geoEventsResp } = useGlobalEventsFeed('geopolitical');

  const countryRows = (countryResp?.items ?? []) as CountryRiskRow[];
  const geoEvents = geoEventsResp?.items ?? [];

  const columns: DataTableColumn<CountryRiskRow>[] = [
    { key: 'country', header: 'Region / Country', sortable: true, sortValue: (r) => r.country_name, render: (r) => <span className="font-semibold text-[#172033]">{r.country_name}</span> },
    { key: 'geo', header: 'Geopolitical', align: 'right', sortable: true, sortValue: (r) => r.geopolitical_risk_score, render: (r) => <span className="rv-tabular">{r.geopolitical_risk_score}</span> },
    { key: 'pol', header: 'Political', align: 'right', sortable: true, sortValue: (r) => r.political_risk_score, render: (r) => <span className="rv-tabular">{r.political_risk_score}</span> },
    { key: 'comp', header: 'Composite', align: 'right', sortable: true, sortValue: (r) => r.composite_risk_score, render: (r) => <span className="rv-tabular font-semibold">{r.composite_risk_score}/100</span> },
    { key: 'level', header: 'Risk Tier', align: 'right', render: (r) => <RiskBadge level={r.risk_level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Geopolitical Risk"
        description="Cross-border conflicts, maritime corridors, sanctions, and evidence-mapped company exposure."
        badge={<Badge variant={countryResp ? 'positive' : 'warning'}>Backend Country & Event Feeds</Badge>}
      />

      <DataFreshnessBanner freshness={countryResp?.freshness as Record<string, unknown>} />

      {isError && (
        <ErrorState title="Unable to load geopolitical feed" onRetry={() => void refetch()} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-3">
          <SectionHeader
            title="Global Geopolitical Risk Map"
            subtitle={
              selectedPin
                ? `Selected: ${selectedPin.name} (Risk Score ${selectedPin.score}/100)`
                : 'Select a region node to inspect corridor exposure'
            }
          />
          <WorldRiskMap selectedRegionId={selectedPin?.id} onSelectRegion={setSelectedPin} />
        </Card>

        <Card className="lg:col-span-4 space-y-5">
          <div className="space-y-3">
            <SectionHeader title="Global Event Density" subtitle="Active flashpoint intensity" />
            <ProgressBar label="Red Sea Maritime Corridor" value={86} valueLabel="86 / 100" tone="negative" />
            <ProgressBar label="Eastern Europe Energy & Grain" value={82} valueLabel="82 / 100" tone="negative" />
            <ProgressBar label="East Asia Semiconductor Trade" value={63} valueLabel="63 / 100" tone="warning" />
            <ProgressBar label="South Asia Corridor" value={40} valueLabel="40 / 100" tone="cyan" />
          </div>

          <div className="space-y-2 border-t border-[#E5EAF1] pt-3">
            <p className="text-xs font-semibold text-[#172033]">Evidence-Backed Events</p>
            {geoEvents.map((ev) => (
              <div key={ev.title} className="rounded-[8px] bg-[#F7F9FC] p-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#172033]">{ev.title}</span>
                  <RiskBadge level={ev.severity} />
                </div>
                <p className="text-[11px] text-[#64748B]">{ev.evidence_note}</p>
                {ev.source_url && (
                  <a href={ev.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline">
                    {ev.source_name} <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader title="Regional Geopolitical Risk Matrix" subtitle="Backend country risk feed" />
          {isLoading ? (
            <LoadingState variant="table" rows={4} />
          ) : (
            <DataTable columns={columns} data={countryRows} rowKey={(r) => r.country_code} />
          )}
        </Card>

        <div className="lg:col-span-5">
          <AiInsightCard
            title="AI Geopolitical Intelligence Summary"
            subtitle="Supply-chain & commodity transmission"
            summary="Shipping disruptions in the Red Sea corridor and semiconductor export licensing reviews remain the primary transmission channels into equity margins. Events are mapped strictly to issuers with disclosed operational or trade exposure."
            uncertaintyNote="Phase 6 OpenAI synthesis will summarize live portfolio exposures dynamically."
          />
        </div>
      </div>
    </div>
  );
}
