import { cn } from '@/utils/cn';

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  tone?: 'primary' | 'positive' | 'warning' | 'negative' | 'cyan';
  size?: 'sm' | 'md';
  className?: string;
}

const toneClasses = {
  primary: 'bg-[#2563EB]',
  positive: 'bg-[#16A34A]',
  warning: 'bg-[#D97706]',
  negative: 'bg-[#DC2626]',
  cyan: 'bg-[#0891B2]',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  valueLabel,
  tone = 'primary',
  size = 'md',
  className,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {(label || valueLabel) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="font-medium text-[#172033] truncate">{label}</span>}
          {valueLabel && (
            <span className="rv-tabular font-semibold text-[#64748B] shrink-0">
              {valueLabel}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-[#F1F5F9]',
          size === 'sm' ? 'h-1.5' : 'h-2.5'
        )}
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-300', toneClasses[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
