import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { cn } from '@/utils/cn';

export interface MetricCardProps {
  title: string;
  value: string;
  delta?: string;
  deltaType?: 'positive' | 'negative' | 'neutral';
  subtitle?: string;
  badge?: React.ReactNode;
  sparkline?: number[];
  icon?: React.ReactNode;
  className?: string;
}

export function MetricCard({
  title,
  value,
  delta,
  deltaType = 'neutral',
  subtitle,
  badge,
  sparkline,
  icon,
  className,
}: MetricCardProps) {
  const deltaColor =
    deltaType === 'positive'
      ? 'text-[#16A34A] bg-[#16A34A]/10'
      : deltaType === 'negative'
        ? 'text-[#DC2626] bg-[#DC2626]/10'
        : 'text-[#64748B] bg-[#F1F5F9]';

  const DeltaIcon =
    deltaType === 'positive'
      ? ArrowUpRight
      : deltaType === 'negative'
        ? ArrowDownRight
        : Minus;

  const strokeColor =
    deltaType === 'positive'
      ? '#16A34A'
      : deltaType === 'negative'
        ? '#DC2626'
        : '#2563EB';

  return (
    <Card padding="sm" interactive className={cn('flex flex-col justify-between gap-2.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase truncate">
          {title}
        </span>
        {badge ?? (icon && <span className="text-[#64748B]">{icon}</span>)}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="rv-tabular text-xl font-bold text-[#172033] tracking-tight truncate">
            {value}
          </div>
          {delta && (
            <div className="mt-1.5 flex items-center gap-1.5">
              <span
                className={cn(
                  'rv-tabular inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                  deltaColor
                )}
              >
                <DeltaIcon className="h-3 w-3" aria-hidden="true" />
                {delta}
              </span>
              {subtitle && (
                <span className="text-[11px] text-[#94A3B8] truncate">{subtitle}</span>
              )}
            </div>
          )}
          {!delta && subtitle && (
            <p className="mt-1 text-[11px] text-[#94A3B8] truncate">{subtitle}</p>
          )}
        </div>

        {sparkline && sparkline.length > 1 && (
          <MiniSparkline data={sparkline} stroke={strokeColor} />
        )}
      </div>
    </Card>
  );
}

function MiniSparkline({ data, stroke }: { data: number[]; stroke: string }) {
  const width = 76;
  const height = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
