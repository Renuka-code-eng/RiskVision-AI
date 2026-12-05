import { cn } from '@/utils/cn';

export interface CorrelationHeatmapProps {
  labels: string[];
  matrix: number[][];
}

function cellColor(val: number): string {
  if (val >= 0.85) return 'bg-[#2563EB] text-white';
  if (val >= 0.6) return 'bg-[#3B82F6]/25 text-[#172033]';
  if (val >= 0.3) return 'bg-[#0891B2]/15 text-[#172033]';
  if (val >= 0) return 'bg-[#F1F5F9] text-[#475569]';
  return 'bg-[#16A34A]/15 text-[#16A34A]';
}

export function CorrelationHeatmap({ labels, matrix }: CorrelationHeatmapProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[360px] border-separate border-spacing-1 text-center text-xs">
        <thead>
          <tr>
            <th className="p-1.5 text-left text-[11px] font-semibold text-[#64748B]">Asset</th>
            {labels.map((lbl) => (
              <th key={lbl} className="p-1.5 text-[11px] font-semibold text-[#64748B]">
                {lbl}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((rowLbl, r) => (
            <tr key={rowLbl}>
              <td className="p-1.5 text-left text-[11px] font-semibold text-[#172033]">
                {rowLbl}
              </td>
              {matrix[r]?.map((val, c) => (
                <td
                  key={`${rowLbl}-${labels[c]}`}
                  className={cn(
                    'rv-tabular rounded-[6px] px-2 py-2 font-semibold',
                    cellColor(val)
                  )}
                >
                  {val.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
