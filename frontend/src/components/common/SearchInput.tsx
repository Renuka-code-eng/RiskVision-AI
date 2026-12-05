import * as React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  shortcutHint?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      className,
      value,
      onChange,
      onClear,
      placeholder = 'Search...',
      shortcutHint,
      ...props
    },
    ref
  ) => {
    return (
      <div className={cn('relative flex items-center w-full', className)}>
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-[#94A3B8]"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-9 text-sm text-[#172033] placeholder:text-[#94A3B8] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          {...props}
        />
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              onClear?.();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 rounded-md p-1 text-[#94A3B8] hover:bg-[#E5EAF1]/60 hover:text-[#172033] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          shortcutHint && (
            <kbd className="pointer-events-none absolute right-2.5 hidden sm:inline-flex items-center rounded border border-[#E5EAF1] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#94A3B8]">
              {shortcutHint}
            </kbd>
          )
        )}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
