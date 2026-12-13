import * as React from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RiskBadge, SearchInput, SelectDropdown } from '@/components/common';
import type { RiskLevel } from '@/types';

export interface RegionPin {
  id: string;
  name: string;
  country: string;
  region: string;
  location?: string | null;
  latitude: number;
  longitude: number;
  category: 'political' | 'geopolitical' | 'climate';
  level: RiskLevel;
  score?: number;
  summary: string;
  sourceName: string;
  sourceUrl?: string | null;
  timestamp: string;
  verificationStatus: string;
  evidenceNote?: string | null;
  hazardClass?: string | null;
}

const COLOR_BY_LEVEL: Record<RiskLevel, string> = {
  low: '#16A34A',
  moderate: '#D97706',
  elevated: '#EA580C',
  high: '#DC2626',
  critical: '#991B1B',
};

export interface WorldRiskMapProps {
  events?: RegionPin[];
  selectedRegionId?: string;
  onSelectRegion?: (pin: RegionPin) => void;
  defaultCategory?: 'all' | 'political' | 'geopolitical' | 'climate';
  heightClass?: string;
}

export function WorldRiskMap({
  events = [],
  selectedRegionId,
  onSelectRegion,
  defaultCategory = 'all',
  heightClass = 'h-[360px]',
}: WorldRiskMapProps) {
  const mapContainerRef = React.useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = React.useRef<L.Map | null>(null);
  const layerGroupRef = React.useRef<L.LayerGroup | null>(null);

  const [countrySearch, setCountrySearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<string>(defaultCategory);

  const validEvents = React.useMemo(
    () =>
      events.filter((e) => {
        if (!Number.isFinite(e.latitude) || !Number.isFinite(e.longitude)) return false;
        const matchCat = categoryFilter === 'all' || e.category === categoryFilter;
        const q = countrySearch.trim().toLowerCase();
        const matchQuery =
          !q ||
          e.country.toLowerCase().includes(q) ||
          e.region.toLowerCase().includes(q) ||
          (e.location || '').toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q);
        return matchCat && matchQuery;
      }),
    [events, categoryFilter, countrySearch]
  );

  React.useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22, 18],
      zoom: 2,
      minZoom: 2,
      maxZoom: 10,
      worldCopyJump: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();
    for (const pin of validEvents) {
      const color = COLOR_BY_LEVEL[pin.level] || '#D97706';
      const isSelected = pin.id === selectedRegionId;
      const marker = L.circleMarker([pin.latitude, pin.longitude], {
        radius: isSelected ? 11 : 8,
        color: '#FFFFFF',
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.88,
      });

      const esc = (s: string) =>
        s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

      marker.bindPopup(
        `<div style="min-width:210px;font-family:Inter,sans-serif;font-size:12px;color:#172033;">
          <div style="font-weight:700;margin-bottom:4px;">${esc(pin.name)}</div>
          <div><strong>Country:</strong> ${esc(pin.country)}</div>
          <div><strong>Region:</strong> ${esc(pin.location || pin.region)}</div>
          <div><strong>Category:</strong> ${esc(pin.category.toUpperCase())} (${esc(pin.level.toUpperCase())})</div>
          <div><strong>Status:</strong> ${esc(pin.verificationStatus.replace('_', ' '))}</div>
          <div><strong>Source:</strong> ${esc(pin.sourceName)}</div>
          <div><strong>Updated:</strong> ${esc(new Date(pin.timestamp).toLocaleString())}</div>
        </div>`
      );

      marker.on('click', () => {
        onSelectRegion?.(pin);
      });

      marker.addTo(group);
    }
  }, [validEvents, selectedRegionId, onSelectRegion]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-56">
          <SearchInput
            value={countrySearch}
            onChange={setCountrySearch}
            placeholder="Search country or region..."
          />
        </div>
        <SelectDropdown
          ariaLabel="Risk map category filter"
          size="sm"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { label: 'All Risk Categories', value: 'all' },
            { label: 'Geopolitical Risk', value: 'geopolitical' },
            { label: 'Political Risk', value: 'political' },
            { label: 'Climate & Hazards', value: 'climate' },
          ]}
        />
        <span className="ml-auto text-[11px] font-medium text-[#64748B]">
          {validEvents.length} verified geo-tagged record(s)
        </span>
      </div>

      <div className="relative w-full overflow-hidden rounded-[12px] border border-[#E5EAF1] bg-[#F7F9FC]">
        <div
          ref={mapContainerRef}
          className={`w-full ${heightClass} z-0`}
          aria-label="Interactive global risk geographic map"
        />
        {validEvents.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center z-[400]">
            <span className="rounded-full border border-[#E5EAF1] bg-white/95 px-3 py-1 text-xs font-medium text-[#64748B] shadow-xs">
              No verified geo-tagged events match the current filter (no placeholder markers shown)
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level="low" customLabel="Low" />
          <RiskBadge level="moderate" customLabel="Moderate" />
          <RiskBadge level="elevated" customLabel="Elevated" />
          <RiskBadge level="high" customLabel="High" />
          <RiskBadge level="critical" customLabel="Critical" />
        </div>
        <span className="text-[11px] text-[#64748B]">
          Click any marker for country, coordinates, source, and timestamp
        </span>
      </div>
    </div>
  );
}
