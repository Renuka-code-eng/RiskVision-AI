import * as React from 'react';
import { cn } from '@/utils/cn';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function Tabs({
  items,
  activeId,
  onChange,
  variant = 'pill',
  className,
}: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        variant === 'pill'
          ? 'inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-1'
          : 'flex items-center gap-5 border-b border-[#E5EAF1] overflow-x-auto',
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
              variant === 'pill'
                ? cn(
                    'min-h-[34px] rounded-[8px] px-3 py-1.5',
                    active
                      ? 'bg-white text-[#172033] shadow-xs border border-[#E5EAF1]'
                      : 'text-[#64748B] hover:text-[#172033]'
                  )
                : cn(
                    'pb-3 pt-1 border-b-2 -mb-px',
                    active
                      ? 'border-[#2563EB] text-[#2563EB]'
                      : 'border-transparent text-[#64748B] hover:text-[#172033]'
                  )
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] rv-tabular',
                  active
                    ? 'bg-[#2563EB]/10 text-[#2563EB]'
                    : 'bg-[#E5EAF1] text-[#64748B]'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
