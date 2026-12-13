import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { cn } from '@/utils/cn';

export interface AiInsightCardProps {
  title: string;
  subtitle?: string;
  summary: string;
  facts?: string[];
  uncertaintyNote?: string;
  badgeLabel?: string;
  variant?: 'hero' | 'standard';
  className?: string;
}

export function AiInsightCard({
  title,
  subtitle,
  summary,
  facts,
  uncertaintyNote,
  badgeLabel = 'OpenAI Grounded Intelligence',
  variant = 'standard',
  className,
}: AiInsightCardProps) {
  const isHero = variant === 'hero';

  return (
    <Card
      className={cn(
        isHero
          ? 'bg-[#172033] border-[#263449] text-white'
          : 'bg-white border-[#E5EAF1] text-[#172033]',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-[10px]',
              isHero ? 'bg-[#2563EB] text-white' : 'bg-[#2563EB]/10 text-[#2563EB]'
            )}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className={cn('text-sm font-semibold', isHero ? 'text-white' : 'text-[#172033]')}>
              {title}
            </h3>
            {subtitle && (
              <p className={cn('text-xs', isHero ? 'text-[#CBD5E1]' : 'text-[#64748B]')}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <Badge variant={isHero ? 'cyan' : 'primary'}>{badgeLabel}</Badge>
      </div>

      <p
        className={cn(
          'mt-3.5 text-xs sm:text-[13px] leading-relaxed',
          isHero ? 'text-[#E2E8F0]' : 'text-[#475569]'
        )}
      >
        {summary}
      </p>

      {facts && facts.length > 0 && (
        <div className="mt-4 space-y-1.5">
          <p
            className={cn(
              'text-[11px] font-semibold uppercase tracking-wider',
              isHero ? 'text-[#CBD5E1]' : 'text-[#64748B]'
            )}
          >
            Verified Factual Inputs
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {facts.map((fact) => (
              <li
                key={fact}
                className={cn(
                  'rounded-[8px] px-3 py-2 text-xs',
                  isHero
                    ? 'bg-white/10 border border-white/15 text-[#F8FAFC]'
                    : 'bg-[#F7F9FC] border border-[#E5EAF1] text-[#172033]'
                )}
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>
      )}

      {uncertaintyNote && (
        <p
          className={cn(
            'mt-3.5 border-t pt-2.5 text-[11px]',
            isHero ? 'border-white/15 text-[#CBD5E1]' : 'border-[#E5EAF1] text-[#64748B]'
          )}
        >
          <strong>Methodology & Uncertainty:</strong> {uncertaintyNote}
        </p>
      )}
    </Card>
  );
}
