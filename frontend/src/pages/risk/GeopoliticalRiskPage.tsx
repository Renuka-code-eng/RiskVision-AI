import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  RiskBadge,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { WorldRiskMap, type RegionPin } from '@/components/charts';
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
  event_count?: number;
}

export function GeopoliticalRiskPage() {
  const [selectedPin, setSelectedPin] = React.useState<RegionPin | null>(null);
  const { data: countryResp, isLoading, isError, refetch } = useCountryRiskFeed();
  const { data: geoEventsResp } = useGlobalEventsFeed('geopolitical');

  const countryRows = (countryResp?.items ?? []) as CountryRiskRow[];
  const geoEvents = geoEventsResp?.items ?? [];

  const mapPins: RegionPin[] = React.useMemo(
    () =>
      geoEvents
        .filter((e) => e.latitude != null && e.longitude != null)
        .map((e, idx) => ({
          id: `geo-${idx}-${e.title.slice(0, 12)}`,
          name: e.title,
          country: e.country,
          region: e.region,
          location: e.location,
          latitude: Number(e.latitude),
          longitude: Number(e.longitude),
          category: 'geopolitical',
          level: e.severity as RiskLevel,
          summary: e.summary,
          sourceName: e.source_name,
          sourceUrl: e.source_url,
          timestamp: e.event_timestamp,
          verificationStatus: e.detailed_verification_status,
          evidenceNote: e.evidence_note,
        })),
    [geoEvents]
  );

  const columns: DataTableColumn<CountryRiskRow>[] = [
    { key: 'country', header: 'Region / Country', sortable: true, sortValue: (r) => r.country_name, render: (r) => <span className="font-semibold text-[#172033]">{r.country_name}</span> },
    { key: 'geo', header: 'Geopolitical', align: 'right', sortable: true, sortValue: (r) => r.geopolitical_risk_score, render: (r) => <span className="rv-tabular">{r.geopolitical_risk_score || '—'}</span> },
    { key: 'pol', header: 'Political', align: 'right', sortable: true, sortValue: (r) => r.political_risk_score, render: (r) => <span className="rv-tabular">{r.political_risk_score || '—'}</span> },
    { key: 'comp', header: 'Event Index', align: 'right', sortable: true, sortValue: (r) => r.composite_risk_score, render: (r) => <span className="rv-tabular font-semibold">{r.composite_risk_score}/100</span> },
    { key: 'level', header: 'Severity Tier', align: 'right', render: (r) => <RiskBadge level={r.risk_level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Geopolitical Risk"
        description="International conflicts, sanctions, maritime corridors, trade disputes, and evidence-mapped geographic exposure."
        badge={
          <Badge variant={geoEvents.length > 0 ? 'positive' : 'warning'}>
            {geoEvents.length > 0 ? `${geoEvents.length} Verified Events` : 'Live Geopolitical Feed'}
          </Badge>
        }
      />

      <DataFreshnessBanner freshness={geoEventsResp?.freshness as Record<string, unknown>} />

      {isError && (
        <ErrorState title="Unable to load geopolitical feed" onRetry={() => void refetch()} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-3">
          <SectionHeader
            title="Global Geopolitical Risk Map"
            subtitle={
              selectedPin
                ? `Selected: ${selectedPin.country} (${selectedPin.location || selectedPin.region})`
                : 'Real world map coordinates — regions without verified events show no fabricated risk markers'
            }
          />
          <WorldRiskMap
            events={mapPins}
            selectedRegionId={selectedPin?.id}
            onSelectRegion={setSelectedPin}
            defaultCategory="geopolitical"
          />
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <SectionHeader
            title="Selected Event & Evidence"
            subtitle="Source attribution & verification status"
          />
          {selectedPin && (
            <div className="rounded-[10px] border border-[#2563EB]/30 bg-[#2563EB]/5 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="primary">{selectedPin.country}</Badge>
                <RiskBadge level={selectedPin.level} />
              </div>
              <p className="font-semibold text-[#172033]">{selectedPin.name}</p>
              <p className="text-[11px] text-[#475569]">
                <strong>Region:</strong> {selectedPin.location || selectedPin.region} ({selectedPin.latitude.toFixed(2)}°, {selectedPin.longitude.toFixed(2)}°)
              </p>
              <p className="text-[11px] text-[#475569]">
                <strong>Verification:</strong> {selectedPin.verificationStatus.replace('_', ' ')} • <strong>Source:</strong> {selectedPin.sourceName}
              </p>
              <p className="text-[11px] text-[#64748B]">
                <strong>Updated:</strong> {new Date(selectedPin.timestamp).toLocaleString()}
              </p>
              {selectedPin.sourceUrl && (
                <a href={selectedPin.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline">
                  View Source <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-2 border-t border-[#E5EAF1] pt-3 max-h-[270px] overflow-y-auto pr-1">
            <p className="text-xs font-semibold text-[#172033]">Active Geopolitical Records ({geoEvents.length})</p>
            {geoEvents.length === 0 ? (
              <EmptyState title="No active geopolitical events" description="No geopolitical records matched live feeds." />
            ) : (
              geoEvents.map((ev) => (
                <div key={ev.title} className="rounded-[8px] bg-[#F7F9FC] p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#172033]">{ev.title}</span>
                    <RiskBadge level={ev.severity} />
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    {ev.country} • {ev.detailed_verification_status.replace('_', ' ')} • {ev.evidence_note}
                  </p>
                  {ev.source_url && (
                    <a href={ev.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline">
                      {ev.source_name} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <SectionHeader
          title="Event-Derived Country Exposure Matrix"
          subtitle="Computed strictly from observed news & hazard event counts (no invented scores)"
        />
        {isLoading ? (
          <LoadingState variant="table" rows={4} />
        ) : countryRows.length === 0 ? (
          <EmptyState title="No country exposure rows yet" description="Waiting for live geo-tagged event feeds." />
        ) : (
          <DataTable columns={columns} data={countryRows} rowKey={(r) => r.country_code} />
        )}
      </Card>
    </div>
  );
}
