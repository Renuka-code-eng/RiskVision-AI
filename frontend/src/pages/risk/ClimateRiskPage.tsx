import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  RiskBadge,
  SectionHeader,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { WorldRiskMap, type RegionPin } from '@/components/charts';
import { useGlobalEventsFeed, type NormalizedGlobalEvent } from '@/hooks/useRiskVisionApi';
import type { RiskLevel } from '@/types';

export function ClimateRiskPage() {
  const [tab, setTab] = React.useState('ALL');
  const [selectedPin, setSelectedPin] = React.useState<RegionPin | null>(null);
  const { data: eventsResp, isLoading, isError, refetch } = useGlobalEventsFeed('climate');

  const climateEvents = eventsResp?.items ?? [];

  const filteredEvents = React.useMemo(
    () =>
      climateEvents.filter((e) => {
        if (tab === 'LIVE_ALERT') return e.hazard_class === 'live_weather_alert';
        if (tab === 'TRANSITION') return (e.sub_category || '').includes('transition');
        return true;
      }),
    [climateEvents, tab]
  );

  const mapPins: RegionPin[] = React.useMemo(
    () =>
      filteredEvents
        .filter((e) => e.latitude != null && e.longitude != null)
        .map((e, idx) => ({
          id: `cli-${idx}-${e.title.slice(0, 12)}`,
          name: e.title,
          country: e.country,
          region: e.region,
          location: e.location,
          latitude: Number(e.latitude),
          longitude: Number(e.longitude),
          category: 'climate',
          level: e.severity as RiskLevel,
          summary: e.summary,
          sourceName: e.source_name,
          sourceUrl: e.source_url,
          timestamp: e.event_timestamp,
          verificationStatus: e.detailed_verification_status,
          evidenceNote: e.evidence_note,
          hazardClass: e.hazard_class,
        })),
    [filteredEvents]
  );

  const liveAlertsCount = climateEvents.filter((e) => e.hazard_class === 'live_weather_alert').length;
  const seismicCount = climateEvents.filter((e) => (e.sub_category || '').includes('seismic')).length;
  const severeCount = climateEvents.filter((e) => ['high', 'critical'].includes(e.severity)).length;

  const columns: DataTableColumn<NormalizedGlobalEvent>[] = [
    { key: 'title', header: 'Hazard / Climate Event', sortable: true, sortValue: (r) => r.title, render: (r) => <span className="font-semibold text-[#172033]">{r.title}</span> },
    {
      key: 'class',
      header: 'Classification',
      render: (r) => (
        <Badge variant={r.hazard_class === 'live_weather_alert' ? 'warning' : 'cyan'}>
          {r.hazard_class === 'live_weather_alert' ? 'Live Alert' : 'Policy / Long-Term'}
        </Badge>
      ),
    },
    { key: 'country', header: 'Country / Region', render: (r) => <span className="text-xs text-[#475569]">{r.country} ({r.region})</span> },
    { key: 'source', header: 'Source', render: (r) => <span className="text-xs text-[#64748B]">{r.source_name}</span> },
    { key: 'level', header: 'Severity', align: 'right', render: (r) => <RiskBadge level={r.severity} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Climate & Environmental Risk"
        description="Real-time NASA EONET natural hazards & USGS seismic observations separated from transition compliance developments."
        badge={
          <Badge variant={climateEvents.length > 0 ? 'positive' : 'warning'}>
            {climateEvents.length > 0 ? `${climateEvents.length} Live Observations` : 'Live Climate Feed'}
          </Badge>
        }
      />

      <DataFreshnessBanner freshness={eventsResp?.freshness as Record<string, unknown>} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Active Live Hazard Alerts" value={`${liveAlertsCount}`} subtitle="NASA EONET + USGS GeoJSON" />
        <MetricCard title="Seismic Events (M4.5+)" value={`${seismicCount}`} subtitle="USGS 7-day summary" />
        <MetricCard
          title="High / Critical Severity"
          value={`${severeCount}`}
          deltaType={severeCount > 0 ? 'negative' : 'neutral'}
          subtitle="Verified threshold alerts"
        />
        <MetricCard title="Geo-Tagged Markers" value={`${mapPins.length}`} subtitle="With exact coordinates" />
      </div>

      {isError && (
        <ErrorState title="Unable to load live climate & hazard feed" onRetry={() => void refetch()} />
      )}

      <FilterBar>
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'ALL', label: 'All Observations', count: climateEvents.length },
            { id: 'LIVE_ALERT', label: 'Live Physical Alerts' },
            { id: 'TRANSITION', label: 'Transition & Policy' },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-3">
          <SectionHeader
            title="Global Climate & Hazard Map"
            subtitle="Coordinates sourced strictly from NASA EONET v3 and USGS Earthquake Hazards feeds"
          />
          <WorldRiskMap
            events={mapPins}
            selectedRegionId={selectedPin?.id}
            onSelectRegion={setSelectedPin}
            defaultCategory="climate"
          />
        </Card>

        <Card className="lg:col-span-4 space-y-3">
          <SectionHeader
            title="Hazard Detail & Provenance"
            subtitle={selectedPin ? `${selectedPin.country} • ${selectedPin.location || selectedPin.region}` : 'Click a marker on the map'}
          />
          {selectedPin ? (
            <div className="space-y-2 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning">
                  {selectedPin.hazardClass === 'live_weather_alert' ? 'Live Hazard Alert' : 'Climate Risk'}
                </Badge>
                <RiskBadge level={selectedPin.level} />
              </div>
              <p className="font-semibold text-[#172033]">{selectedPin.name}</p>
              <p className="text-[11px] text-[#475569]"><strong>Country:</strong> {selectedPin.country} | <strong>Region:</strong> {selectedPin.location || selectedPin.region}</p>
              <p className="text-[11px] text-[#475569]"><strong>Coordinates:</strong> {selectedPin.latitude.toFixed(2)}°, {selectedPin.longitude.toFixed(2)}°</p>
              <p className="text-[11px] text-[#475569]"><strong>Source:</strong> {selectedPin.sourceName}</p>
              <p className="text-[11px] text-[#64748B]"><strong>Observed:</strong> {new Date(selectedPin.timestamp).toLocaleString()}</p>
              {selectedPin.sourceUrl && (
                <a href={selectedPin.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline">
                  Source Feed <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ) : (
            <EmptyState
              title="No hazard selected"
              description="Click any active hazard marker on the map to view coordinates, source, and classification."
            />
          )}
        </Card>
      </div>

      <Card className="space-y-4">
        <SectionHeader
          title="Observed Climate & Hazard Ledger"
          subtitle="Live weather/natural alerts separated from long-term transition items"
        />
        {isLoading ? (
          <LoadingState variant="table" rows={4} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState title="No climate events in this view" description="No active hazards or transition notices matched the selected tab." />
        ) : (
          <DataTable columns={columns} data={filteredEvents} rowKey={(r) => `${r.title}-${r.event_timestamp}`} pageSize={8} />
        )}
      </Card>
    </div>
  );
}
