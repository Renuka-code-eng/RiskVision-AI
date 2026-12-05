import { Calendar } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { DateRangeValue } from '@/types';

const PRESETS: DateRangeValue['preset'][] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  presets?: DateRangeValue['preset'][];
  className?: string;
}

export function DateRangePicker({
  value,
  onChange,
  presets = PRESETS,
  className,
}: DateRangePickerProps) {
  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-1',
        className
      )}
      role="group"
      aria-label="Date range selector"
    >
      <span className="hidden sm:inline-flex items-center px-2 text-[#64748B]">
        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      {presets.map((preset) => {
        const active = value.preset === preset;
        return (
          <button
            key={preset}
            type="button"
            onClick={() => onChange({ ...value, preset })}
            className={cn(
              'min-h-[30px] rounded-[8px] px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
              active
                ? 'bg-white text-[#2563EB] shadow-xs border border-[#E5EAF1]'
                : 'text-[#64748B] hover:text-[#172033]'
            )}
          >
            {preset}
          </button>
        );
      })}
    </div>
  );
}
