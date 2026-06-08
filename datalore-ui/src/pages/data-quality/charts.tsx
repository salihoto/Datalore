import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';

import type { TrendPoint } from './api';

export interface PieSlice {
  name: string;
  value: number;
  color: string;
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
  onSliceClick,
  height = 200,
  innerRadius = 62,
  outerRadius = 92,
  valueClassName = 'text-foreground text-xl font-semibold tabular-nums',
}: {
  data: PieSlice[];
  centerLabel?: string;
  centerValue?: string | number;
  onSliceClick?: (slice: PieSlice) => void;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  valueClassName?: string;
}) {
  const hasData = data.some((d) => d.value > 0);
  const slices = hasData ? data : [{ name: 'No data', value: 1, color: 'var(--muted)' }];

  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer height="100%" width="100%">
        <PieChart>
          <Pie
            cursor={onSliceClick ? 'pointer' : undefined}
            data={slices}
            dataKey="value"
            endAngle={-270}
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={hasData ? 1 : 0}
            startAngle={90}
            stroke="none">
            {slices.map((s, i) => (
              <Cell
                fill={s.color}
                key={i}
                onClick={() => hasData && onSliceClick?.(s)}
              />
            ))}
          </Pie>
          {hasData ? (
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                border: '1px solid var(--border)',
                fontSize: 12,
                background: 'var(--popover)',
                color: 'var(--popover-foreground)',
              }}
            />
          ) : null}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        {centerLabel ? (
          <span className="text-muted-foreground text-xs font-medium">{centerLabel}</span>
        ) : null}
        <span className={valueClassName}>{centerValue ?? 0}</span>
      </div>
    </div>
  );
}

export function ChartLegend({ data }: { data: PieSlice[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
      {data.map((d) => (
        <div className="flex items-center gap-1.5" key={d.name}>
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: d.color }}
          />
          <span className="text-muted-foreground text-[11px]">
            {d.name} <span className="text-foreground font-medium">{d.value}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function AreaTrendChart({
  data,
  color,
  valueFormatter,
}: {
  data: TrendPoint[];
  color: string;
  valueFormatter?: (v: number) => string;
}) {
  const gradientId = `area-${color.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <div className="h-[64px] w-full">
      <ResponsiveContainer height="100%" width="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="timestamp" hide />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: '1px solid var(--border)',
              fontSize: 12,
              background: 'var(--popover)',
              color: 'var(--popover-foreground)',
            }}
            formatter={(v: number) => [valueFormatter ? valueFormatter(v) : v, '']}
            labelFormatter={(ts: number) =>
              new Date(ts).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })
            }
          />
          <Area
            dataKey="value"
            fill={`url(#${gradientId})`}
            stroke={color}
            strokeWidth={2}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
