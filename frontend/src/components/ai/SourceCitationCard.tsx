import { ExternalLink, FileCheck2 } from 'lucide-react';
import { Badge } from '@/components/common/Badge';

export interface SourceCitationCardProps {
  title: string;
  sourceType: string;
  publisher: string;
  timestamp: string;
  url?: string;
}

export function SourceCitationCard({
  title,
  sourceType,
  publisher,
  timestamp,
  url,
}: SourceCitationCardProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0891B2]" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold text-[#172033] truncate">{title}</p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
            <Badge variant="neutral">{sourceType}</Badge>
            <span>{publisher}</span>
            <span>•</span>
            <span>{timestamp}</span>
          </div>
        </div>
      </div>

      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open source ${title}`}
          className="rounded-md p-1.5 text-[#2563EB] hover:bg-white shrink-0"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}
