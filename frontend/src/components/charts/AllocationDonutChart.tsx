import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

export interface AllocationSlice {
  name: string;
  value: number;
  color: string;
}

export interface AllocationDonutChartProps {
  data: AllocationSlice[];
  centerLabel?: string;
  centerValue?: string;
  height?: number;
}

export function AllocationDonutChart({
  data,
  centerLabel,
  centerValue,
  height = 200,
}: AllocationDonutChartProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-[170px] shrink-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={76}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => `${value.toFixed(1)}%`}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E5EAF1',
                borderRadius: '10px',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {(centerLabel || centerValue) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue && (
              <span className="rv-tabular text-sm font-bold text-[#172033]">
                {centerValue}
              </span>
            )}
            {centerLabel && (
              <span className="text-[10px] font-medium text-[#64748B]">
                {centerLabel}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 w-full space-y-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-xs gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="text-[#172033] font-medium truncate">{item.name}</span>
            </div>
            <span className="rv-tabular font-semibold text-[#64748B]">
              {item.value.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
