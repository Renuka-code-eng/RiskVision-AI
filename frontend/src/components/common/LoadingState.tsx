import { cn } from '@/utils/cn';

export interface LoadingStateProps {
  variant?: 'cards' | 'table' | 'panel';
  rows?: number;
  label?: string;
  className?: string;
}

export function LoadingState({
  variant = 'panel',
  rows = 4,
  label = 'Loading analytical workspace...',
  className,
}: LoadingStateProps) {
  if (variant === 'cards') {
    return (
      <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3', className)} aria-label={label}>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-[12px] border border-[#E5EAF1] bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-[#E5EAF1]" />
            <div className="mt-4 h-6 w-32 rounded bg-[#E5EAF1]" />
            <div className="mt-3 h-3 w-20 rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className={cn('overflow-hidden rounded-[12px] border border-[#E5EAF1] bg-white p-4 space-y-3', className)}
        aria-label={label}
      >
        <div className="h-4 w-48 animate-pulse rounded bg-[#E5EAF1]" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 w-full animate-pulse rounded-[8px] bg-[#F1F5F9]" />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn('rounded-[12px] border border-[#E5EAF1] bg-white p-6 space-y-4', className)}
      aria-label={label}
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-40 animate-pulse rounded bg-[#E5EAF1]" />
        <div className="h-6 w-20 animate-pulse rounded-full bg-[#F1F5F9]" />
      </div>
      <div className="h-48 w-full animate-pulse rounded-[10px] bg-[#F7F9FC]" />
    </div>
  );
}
