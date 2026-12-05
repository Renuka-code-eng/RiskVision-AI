import * as React from 'react';
import { cn } from '@/utils/cn';

export interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-1',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#172033]">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-sm text-[#64748B] max-w-3xl leading-relaxed">
            {description}
          </p>
        )}
        {meta && <div className="pt-0.5 text-xs text-[#94A3B8]">{meta}</div>}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
