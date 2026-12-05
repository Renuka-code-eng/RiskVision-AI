import { ExternalLink, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { RiskBadge } from '@/components/common/RiskBadge';
import type { NewsItem } from '@/types';

const sentimentVariantMap = {
  positive: 'positive',
  neutral: 'neutral',
  negative: 'negative',
  mixed: 'warning',
} as const;

export interface NewsCardProps {
  item: NewsItem;
  onSelectSymbol?: (symbol: string) => void;
}

export function NewsCard({ item, onSelectSymbol }: NewsCardProps) {
  return (
    <Card padding="md" interactive className="flex flex-col justify-between gap-3">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary" className="capitalize">
              {item.category}
            </Badge>
            <Badge variant={sentimentVariantMap[item.sentiment]} className="capitalize">
              {item.sentiment} Sentiment
            </Badge>
            <Badge variant="neutral">{item.country}</Badge>
          </div>
          <RiskBadge level={item.impactLevel} />
        </div>

        <h3 className="text-sm font-semibold text-[#172033] leading-snug">{item.title}</h3>
        <p className="text-xs text-[#64748B] leading-relaxed">{item.summary}</p>

        <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#2563EB]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Impact Assessment Preview</span>
          </div>
          <p className="mt-1 text-[#475569] leading-relaxed">{item.aiImpactNote}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF1] pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.relatedSymbols.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => onSelectSymbol?.(sym)}
              className="rounded-md border border-[#E5EAF1] bg-[#F7F9FC] px-2 py-0.5 text-[11px] font-semibold text-[#172033] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
            >
              {sym}
            </button>
          ))}
        </div>

        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:underline"
        >
          <span>{item.publisher}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </Card>
  );
}
