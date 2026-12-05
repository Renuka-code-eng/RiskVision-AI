import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { SelectOption } from '@/types';

export interface SelectDropdownProps {
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export function SelectDropdown({
  options,
  value,
  onChange,
  label,
  icon,
  ariaLabel,
  className,
  size = 'md',
}: SelectDropdownProps) {
  return (
    <div className={cn('inline-flex flex-col gap-1', className)}>
      {label && (
        <label className="text-xs font-medium text-[#64748B]">{label}</label>
      )}
      <div className="relative inline-flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3 text-[#64748B]">
            {icon}
          </span>
        )}
        <select
          aria-label={ariaLabel ?? label ?? 'Select option'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'appearance-none rounded-[10px] border border-[#E5EAF1] bg-white text-sm font-medium text-[#172033] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 cursor-pointer pr-8',
            icon ? 'pl-9' : 'pl-3',
            size === 'sm' ? 'h-9 text-xs' : 'h-10 text-sm'
          )}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#64748B]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
