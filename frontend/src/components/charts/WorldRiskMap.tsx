import { RiskBadge } from '@/components/common/RiskBadge';
import type { RiskLevel } from '@/types';

export interface RegionPin {
  id: string;
  name: string;
  x: number;
  y: number;
  score: number;
  level: RiskLevel;
}

const REGION_PINS: RegionPin[] = [
  { id: 'na', name: 'North America', x: 165, y: 112, score: 44, level: 'moderate' },
  { id: 'sa', name: 'South America', x: 245, y: 222, score: 51, level: 'moderate' },
  { id: 'eu', name: 'Europe', x: 432, y: 98, score: 56, level: 'elevated' },
  { id: 'ee', name: 'Eastern Europe', x: 486, y: 95, score: 82, level: 'critical' },
  { id: 'mena', name: 'Red Sea / MENA', x: 495, y: 152, score: 78, level: 'high' },
  { id: 'in', name: 'India & South Asia', x: 585, y: 160, score: 40, level: 'moderate' },
  { id: 'ea', name: 'East Asia', x: 668, y: 122, score: 63, level: 'elevated' },
  { id: 'au', name: 'Oceania', x: 690, y: 242, score: 26, level: 'low' },
];

const fillByLevel: Record<RiskLevel, string> = {
  low: '#16A34A',
  moderate: '#D97706',
  elevated: '#EA580C',
  high: '#DC2626',
  critical: '#991B1B',
};

export interface WorldRiskMapProps {
  selectedRegionId?: string;
  onSelectRegion?: (pin: RegionPin) => void;
}

export function WorldRiskMap({ selectedRegionId, onSelectRegion }: WorldRiskMapProps) {
  return (
    <div className="space-y-3">
      <div className="relative w-full overflow-hidden rounded-[12px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
        <svg viewBox="0 0 820 320" className="w-full h-auto" role="img" aria-label="Global geopolitical risk map">
          {/* Stylized world landmass silhouettes */}
          <g fill="#DCE4F0" stroke="#CBD5E1" strokeWidth="1">
            {/* North America */}
            <path d="M85 65 L235 55 L265 110 L210 155 L155 155 L110 115 Z" />
            {/* South America */}
            <path d="M210 175 L275 182 L292 238 L248 295 L220 260 Z" />
            {/* Europe */}
            <path d="M395 62 L515 58 L525 115 L455 122 L405 108 Z" />
            {/* Africa & MENA */}
            <path d="M405 130 L525 132 L542 188 L495 268 L440 250 L415 178 Z" />
            {/* Asia */}
            <path d="M525 60 L725 65 L745 142 L675 175 L595 192 L545 150 Z" />
            {/* Australia */}
            <path d="M645 215 L735 218 L742 272 L658 275 Z" />
          </g>

          {/* Regional Risk Nodes */}
          {REGION_PINS.map((pin) => {
            const active = pin.id === selectedRegionId;
            return (
              <g
                key={pin.id}
                onClick={() => onSelectRegion?.(pin)}
                className="cursor-pointer"
              >
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={active ? 18 : 13}
                  fill={fillByLevel[pin.level]}
                  fillOpacity={0.22}
                />
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={active ? 8 : 6}
                  fill={fillByLevel[pin.level]}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={pin.x}
                  y={pin.y + 20}
                  textAnchor="middle"
                  className="fill-[#172033] text-[10px] font-semibold"
                >
                  {pin.name} ({pin.score})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level="low" customLabel="Low (<30)" />
          <RiskBadge level="moderate" customLabel="Moderate (30-54)" />
          <RiskBadge level="elevated" customLabel="Elevated (55-74)" />
          <RiskBadge level="high" customLabel="High (75+)" />
        </div>
        <span className="text-[11px] text-[#94A3B8]">Click a region node to inspect drivers</span>
      </div>
    </div>
  );
}
