import { Badge } from '@/components/common/Badge';
import type { RiskLevel } from '@/types';

const riskMap: Record<
  RiskLevel,
  { label: string; variant: 'positive' | 'cyan' | 'warning' | 'negative'; dot: string }
> = {
  low: { label: 'Low Risk', variant: 'positive', dot: 'bg-[#16A34A]' },
  moderate: { label: 'Moderate', variant: 'cyan', dot: 'bg-[#0891B2]' },
  elevated: { label: 'Elevated', variant: 'warning', dot: 'bg-[#D97706]' },
  high: { label: 'High Risk', variant: 'negative', dot: 'bg-[#DC2626]' },
  critical: { label: 'Critical', variant: 'negative', dot: 'bg-[#DC2626]' },
};

export interface RiskBadgeProps {
  level: RiskLevel;
  customLabel?: string;
  showDot?: boolean;
}

export function RiskBadge({ level, customLabel, showDot = true }: RiskBadgeProps) {
  const cfg = riskMap[level];
  return (
    <Badge variant={cfg.variant}>
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />}
      {customLabel ?? cfg.label}
    </Badge>
  );
}
