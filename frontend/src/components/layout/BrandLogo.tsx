import { cn } from '@/utils/cn';

export interface BrandLogoProps {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  collapsed = false,
  size = 'md',
  showTagline = false,
  className,
}: BrandLogoProps) {
  const iconDim = size === 'lg' ? 40 : size === 'sm' ? 28 : 34;

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M20 3L6 8.5V19.5C6 28.1 12 35.1 20 37.5C28 35.1 34 28.1 34 19.5V8.5L20 3Z"
          fill="#172033"
        />
        <path
          d="M20 5.5L8.5 10V19.5C8.5 26.8 13.4 32.8 20 34.9C26.6 32.8 31.5 26.8 31.5 19.5V10L20 5.5Z"
          fill="url(#rv-shield-grad)"
        />
        <rect x="13" y="21" width="3" height="7" rx="1" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="18.5" y="17" width="3" height="11" rx="1" fill="#FFFFFF" fillOpacity="0.95" />
        <rect x="24" y="13" width="3" height="15" rx="1" fill="#FFFFFF" />
        <path
          d="M11 21L17.5 15.5L22 18L29 11"
          stroke="#4ADE80"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 11H29V14.5"
          stroke="#4ADE80"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="rv-shield-grad" x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563EB" />
            <stop offset="0.6" stopColor="#0891B2" />
            <stop offset="1" stopColor="#16A34A" />
          </linearGradient>
        </defs>
      </svg>

      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-baseline gap-1 font-bold tracking-tight text-[#172033]">
            <span className={size === 'lg' ? 'text-xl' : 'text-[16px]'}>RiskVision</span>
            <span className={cn('text-[#2563EB]', size === 'lg' ? 'text-xl' : 'text-[16px]')}>
              AI
            </span>
          </div>
          {showTagline && (
            <p className="text-[11px] font-medium text-[#64748B] truncate">
              See Beyond the Market.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
