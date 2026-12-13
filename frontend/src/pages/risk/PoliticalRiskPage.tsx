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
  SectionHeader,
  Tabs,
} from '@/components/common';
import { WorldRiskMap, type RegionPin } from '@/components/charts';
import { useGlobalEventsFeed } from '@/hooks/useRiskVisionApi';
import type { RiskLevel } from '@/types';

export function PoliticalRiskPage() {
  const [countryTab, setCountryTab] = React.useState('all');
  const [selectedPin, setSelectedPin] = React.useState<RegionPin | null>(null);
  const { data, isLoading, isError, refetch } = useGlobalEventsFeed(undefined, countryTab);

  const politicalEvents = React.useMemo(
    () =>
      (data?.items ?? []).filter(
        (e) => e.event_type === 'political' || e.event_type === 'regulatory'
      ),
    [data?.items]
  );

  const mapPins: RegionPin[] = React.useMemo(
    () =>
      politicalEvents
        .filter((e) => e.latitude != null && e.longitude != null)
        .map((e, idx) => ({
          id: `pol-${idx}-${e.title.slice(0, 12)}`,
          name: e.title,
          country: e.country,
          region: e.region,
          location: e.location,
          latitude: Number(e.latitude),
          longitude: Number(e.longitude),
          category: 'political',
          level: e.severity as RiskLevel,
          summary: e.summary,
          sourceName: e.source_name,
          sourceUrl: e.source_url,
          timestamp: e.event_timestamp,
          verificationStatus: e.detailed_verification_status,
          evidenceNote: e.evidence_note,
        })),
    [politicalEvents]
  );

  const uniqueCountries = new Set(politicalEvents.map((e) => e.country)).size;
  const elevatedCount = politicalEvents.filter((e) =>
    ['elevated', 'high', 'critical'].includes(e.severity)
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Political & Regulatory Risk"
        description="Elections, policy changes, fiscal/tax decisions, and regulatory developments mapped geographically from verified news feeds."
        badge={
          <Badge variant={politicalEvents.length > 0 ? 'positive' : 'warning'}>
            {politicalEvents.length > 0 ? `${politicalEvents.length} Political Events` : 'Live Event Feed'}
          </Badge>
        }
      />

      <DataFreshnessBanner freshness={data?.freshness as Record<string, unknown>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard title="Tracked Political Events" value={`${politicalEvents.length}`} subtitle="From live provider feeds" />
        <MetricCard title="Countries / Regions" value={`${uniqueCountries}`} subtitle="With geo-tagged developments" />
        <MetricCard
          title="Elevated / High Alerts"
          value={`${elevatedCount}`}
          deltaType={elevatedCount > 0 ? 'negative' : 'neutral'}
          subtitle="Verified severity >= Elevated"
        />
      </div>

      <FilterBar>
        <Tabs
          activeId={countryTab}
          onChange={setCountryTab}
          items={[
            { id: 'all', label: 'All Countries' },
            { id: 'India', label: 'India' },
            { id: 'United States', label: 'United States' },
            { id: 'Europe', label: 'Europe' },
          ]}
        />
      </FilterBar>

      {isError && (
        <ErrorState title="Unable to load political risk events" onRetry={() => void refetch()} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-3">
          <SectionHeader
            title="Interactive Political Risk Map"
            subtitle="Click a marker to inspect country, region, evidence, source, and timestamp"
          />
          <WorldRiskMap
            events={mapPins}
            selectedRegionId={selectedPin?.id}
            onSelectRegion={setSelectedPin}
            defaultCategory="political"
          />
        </Card>

        <Card className="lg:col-span-4 space-y-3">
          <SectionHeader
            title="Selected Region / Event Detail"
            subtitle={selectedPin ? `${selectedPin.country} • ${selectedPin.location || selectedPin.region}` : 'Click a map marker'}
          />
          {selectedPin ? (
            <div className="space-y-2.5 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="primary">Political Risk</Badge>
                <RiskBadge level={selectedPin.level} />
              </div>
              <p className="font-semibold text-[#172033]">{selectedPin.name}</p>
              <div className="space-y-1 text-[11px] text-[#475569]">
                <p><strong>Country:</strong> {selectedPin.country}</p>
                <p><strong>Region:</strong> {selectedPin.location || selectedPin.region}</p>
                <p><strong>Coordinates:</strong> {selectedPin.latitude.toFixed(2)}°, {selectedPin.longitude.toFixed(2)}°</p>
                <p><strong>Status:</strong> {selectedPin.verificationStatus.replace('_', ' ')}</p>
                <p><strong>Source:</strong> {selectedPin.sourceName}</p>
                <p><strong>Last Updated:</strong> {new Date(selectedPin.timestamp).toLocaleString()}</p>
              </div>
              <p className="text-[11px] text-[#64748B]">{selectedPin.summary}</p>
              {selectedPin.sourceUrl && (
                <a
                  href={selectedPin.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                >
                  Open Source Article <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ) : (
            <EmptyState
              title="No marker selected"
              description="Click any country or event marker on the map to inspect political risk details."
            />
          )}
        </Card>
      </div>

      {isLoading ? (
        <LoadingState variant="cards" rows={2} />
      ) : politicalEvents.length === 0 ? (
        <EmptyState title="No political events matched the active filter" />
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
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>{evt.source_name} • {new Date(evt.event_timestamp).toLocaleDateString()}</span>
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
