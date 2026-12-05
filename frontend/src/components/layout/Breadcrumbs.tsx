import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NAVIGATION_GROUPS } from '@/constants/navigation';

export function Breadcrumbs() {
  const { pathname } = useLocation();

  let matchedGroupTitle = 'OVERVIEW';
  let matchedLabel = 'Financial Dashboard';

  for (const group of NAVIGATION_GROUPS) {
    const found = group.items.find((item) => item.path === pathname);
    if (found) {
      matchedGroupTitle = group.title;
      matchedLabel = found.label;
      break;
    }
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#172033] transition-colors"
      >
        <Home className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">RiskVision AI</span>
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
      <span className="hidden md:inline text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
        {matchedGroupTitle}
      </span>
      <ChevronRight className="hidden md:inline h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
      <span className="font-semibold text-[#172033] truncate">{matchedLabel}</span>
    </nav>
  );
}
