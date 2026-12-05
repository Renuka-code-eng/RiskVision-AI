import { Clock, Info } from 'lucide-react';
import { Badge } from '@/components/common/Badge';

export interface DataFreshnessMeta {
  last_updated_at?: string;
  provider_name?: string;
  data_period?: string;
  data_coverage?: number;
  is_live?: boolean;
  is_delayed?: boolean;
  freshness_warning?: string | null;
}

export interface DataFreshnessBannerProps {
  freshness?: DataFreshnessMeta;
  warnings?: string[];
  methodology?: string;
}

export function DataFreshnessBanner({
  freshness,
  warnings,
  methodology,
}: DataFreshnessBannerProps) {
  if (!freshness && (!warnings || warnings.length === 0) && !methodology) {
    return null;
  }

  return (
    <div className="rounded-[12px] border border-[#E5EAF1] bg-white px-4 py-3 text-xs space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[#64748B]">
          <Clock className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
          {freshness?.provider_name && (
            <span>
              Provider: <strong className="text-[#172033]">{freshness.provider_name}</strong>
            </span>
          )}
          {freshness?.data_period && (
            <span>
              • Period: <strong className="text-[#172033]">{freshness.data_period}</strong>
            </span>
          )}
          {typeof freshness?.data_coverage === 'number' && (
            <span>
              • Coverage:{' '}
              <strong className="text-[#172033]">
                {Math.round(freshness.data_coverage * 100)}%
              </strong>
            </span>
          )}
          {freshness?.last_updated_at && (
            <span>
              • Updated:{' '}
              <strong className="text-[#172033]">
                {new Date(freshness.last_updated_at).toLocaleString()}
              </strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {freshness && (
            <Badge variant={freshness.is_live && !freshness.is_delayed ? 'positive' : 'warning'}>
              {freshness.is_live && !freshness.is_delayed ? 'Live Feed' : 'Delayed / Sample Fixture'}
            </Badge>
          )}
          {methodology && <Badge variant="cyan">{methodology}</Badge>}
        </div>
      </div>

      {(freshness?.freshness_warning || (warnings && warnings.length > 0)) && (
        <div className="flex items-start gap-1.5 pt-1 text-[11px] text-[#D97706]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {freshness?.freshness_warning}
            {warnings && warnings.length > 0 ? ` ${warnings.join(' ')}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
