import { cn } from '@/utils/cn';
import type { RiskLevel } from '@/types';

export interface RiskScoreIndicatorProps {
  score: number;
  maxScore?: number;
  label?: string;
  level?: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function inferLevel(score: number): RiskLevel {
  if (score < 30) return 'low';
  if (score < 55) return 'moderate';
  if (score < 75) return 'elevated';
  return 'high';
}

const strokeColors: Record<RiskLevel, string> = {
  low: '#16A34A',
  moderate: '#D97706',
  elevated: '#EA580C',
  high: '#DC2626',
  critical: '#991B1B',
};

const levelText: Record<RiskLevel, string> = {
  low: 'Low Risk',
  moderate: 'Moderate',
  elevated: 'Elevated',
  high: 'High Risk',
  critical: 'Critical',
};

export function RiskScoreIndicator({
  score,
  maxScore = 100,
  label,
  level,
  size = 'md',
  className,
}: RiskScoreIndicatorProps) {
  const clamped = Math.max(0, Math.min(score, maxScore));
  const pct = (clamped / maxScore) * 100;
  const resolvedLevel = level ?? inferLevel(pct);
  const dim = size === 'sm' ? 76 : size === 'lg' ? 128 : 104;
  const strokeWidth = size === 'sm' ? 7 : size === 'lg' ? 10 : 8;
  const radius = (dim - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div className={cn('inline-flex flex-col items-center gap-1.5', className)}>
      <div className="relative inline-flex items-center justify-center" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="-rotate-90" aria-hidden="true">
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke="#E5EAF1"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke={strokeColors[resolvedLevel]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="rv-tabular text-lg font-bold text-[#172033] leading-none">
            {clamped}
            <span className="text-[11px] font-medium text-[#94A3B8]">/{maxScore}</span>
          </span>
          <span
            className="mt-1 text-[10px] font-semibold uppercase tracking-wide"
            style={{ color: strokeColors[resolvedLevel] }}
          >
            {levelText[resolvedLevel]}
          </span>
        </div>
      </div>
      {label && <span className="text-xs font-medium text-[#64748B]">{label}</span>}
    </div>
  );
}
