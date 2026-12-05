import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Badge,
  Card,
  DataFreshnessBanner,
  DataTable,
  ErrorState,
  FilterBar,
  LoadingState,
  MetricCard,
  PageHeader,
  RiskBadge,
  RiskScoreIndicator,
  SectionHeader,
  Tabs,
  type DataTableColumn,
} from '@/components/common';
import { useGlobalEventsFeed } from '@/hooks/useRiskVisionApi';
import type { RiskLevel } from '@/types';

interface ClimateExposureRow {
  sector: string;
  hazardType: 'Physical' | 'Transition';
  primaryDriver: string;
  exposureScore: number;
  level: RiskLevel;
}

const CLIMATE_ROWS: ClimateExposureRow[] = [
  { sector: 'Coastal Port & Refining', hazardType: 'Physical', primaryDriver: 'Cyclone & Storm Surge', exposureScore: 68, level: 'elevated' },
  { sector: 'Agriculture & Rural FMCG', hazardType: 'Physical', primaryDriver: 'Monsoon Deficit & Heat Stress', exposureScore: 62, level: 'elevated' },
  { sector: 'Thermal Power & Metals', hazardType: 'Transition', primaryDriver: 'Carbon Pricing & CBAM', exposureScore: 74, level: 'high' },
  { sector: 'Information Technology', hazardType: 'Transition', primaryDriver: 'Data-Center Renewable PPA', exposureScore: 22, level: 'low' },
];

export function ClimateRiskPage() {
  const [tab, setTab] = React.useState('ALL');
  const { data: eventsResp, isLoading, isError, refetch } = useGlobalEventsFeed('climate');

  const rows = CLIMATE_ROWS.filter((r) => tab === 'ALL' || r.hazardType === tab);
  const climateEvents = eventsResp?.items ?? [];

  const columns: DataTableColumn<ClimateExposureRow>[] = [
    { key: 'sector', header: 'Exposed Sector', sortable: true, sortValue: (r) => r.sector, render: (r) => <span className="font-semibold text-[#172033]">{r.sector}</span> },
    { key: 'type', header: 'Risk Class', render: (r) => <Badge variant={r.hazardType === 'Physical' ? 'warning' : 'cyan'}>{r.hazardType}</Badge> },
    { key: 'driver', header: 'Primary Driver', render: (r) => <span className="text-[#475569]">{r.primaryDriver}</span> },
    { key: 'score', header: 'Score', align: 'right', sortable: true, sortValue: (r) => r.exposureScore, render: (r) => <span className="rv-tabular font-semibold">{r.exposureScore}/100</span> },
    { key: 'level', header: 'Severity', align: 'right', render: (r) => <RiskBadge level={r.level} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Climate & Environmental Risk"
        description="Physical hazards (floods, cyclones, heat, water stress) and transition risks (carbon rules, compliance) mapped with geographic evidence."
        badge={<Badge variant={eventsResp ? 'positive' : 'warning'}>Backend Climate Feed Connected</Badge>}
      />

      <DataFreshnessBanner freshness={eventsResp?.freshness as Record<string, unknown>} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Physical Hazard Index" value="54 / 100" deltaType="negative" subtitle="Coastal & Agri Exposure" />
        <MetricCard title="Transition Exposure" value="48 / 100" subtitle="Carbon & Energy Mix" />
        <MetricCard title="High-Exposure Sectors" value="1 Sector" subtitle="Thermal & Heavy Metals" />
        <MetricCard title="Active Advisories" value={`${climateEvents.length} Events`} subtitle="Evidence-Mapped" />
      </div>

      {isError && (
        <ErrorState title="Unable to load climate risk feed" onRetry={() => void refetch()} />
      )}

      <FilterBar>
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'ALL', label: 'All Climate Risks', count: CLIMATE_ROWS.length },
            { id: 'Physical', label: 'Physical Risk' },
            { id: 'Transition', label: 'Transition Risk' },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-4">
          <SectionHeader title="Sector Vulnerability Matrix" subtitle="Physical vs regulatory transition classification" />
          <DataTable columns={columns} data={rows} rowKey={(r) => r.sector} />
        </Card>
        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <SectionHeader title="Composite Climate Score" subtitle="Evidence-based exposure" />
          <div className="flex justify-center">
            <RiskScoreIndicator score={46} size="lg" label="Moderate Exposure" />
          </div>
          {isLoading ? (
            <LoadingState variant="panel" />
          ) : (
            <div className="space-y-2 border-t border-[#E5EAF1] pt-3">
              {climateEvents.map((ev) => (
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
          )}
        </Card>
      </div>
    </div>
  );
}
