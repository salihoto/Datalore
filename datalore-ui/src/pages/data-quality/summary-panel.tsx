import { Activity, HeartPulse, Layers } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { TestSummary } from './api';
import { DonutChart, PieSlice } from './charts';

const GREEN = '#48ca9e';
const RED = '#f24822';
const YELLOW = '#ffbe0e';
const BLUE = '#3ca2f4';
const GREY = '#e9eaeb';

function pct(value: number, total: number): string {
  if (!total) return '0%';

  return `${((value / total) * 100).toFixed(2).replace(/\.00$/, '')}%`;
}

function SummaryCard({
  title,
  value,
  icon,
  iconColor,
  data,
  percentage,
  showLegend,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  iconColor: string;
  data: PieSlice[];
  percentage: string;
  showLegend?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex size-7 items-center justify-center rounded-full"
              style={{ backgroundColor: `${iconColor}1f`, color: iconColor }}>
              {icon}
            </span>
            <span className="text-sm font-medium">{title}</span>
          </div>
          <span className="text-foreground text-3xl font-semibold tabular-nums">
            {value.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {showLegend ? (
            <div className="flex flex-col gap-1">
              {data.map((d) => (
                <div className="flex items-center gap-1.5" key={d.name}>
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-muted-foreground text-xs">
                    {d.name}{' '}
                    <span className="text-foreground font-medium">{d.value}</span>
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <div className="w-[110px]">
            <DonutChart
              centerValue={percentage}
              data={data}
              height={110}
              innerRadius={34}
              outerRadius={50}
              valueClassName="text-foreground text-sm font-semibold tabular-nums"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PieChartSummaryPanel({ summary }: { summary: TestSummary }) {
  const testData: PieSlice[] = [
    { name: 'Success', value: summary.success, color: GREEN },
    { name: 'Aborted', value: summary.aborted, color: YELLOW },
    { name: 'Failed', value: summary.failed, color: RED },
  ];
  const healthyData: PieSlice[] = [
    { name: 'Healthy', value: summary.healthy, color: GREEN },
    {
      name: 'Unhealthy',
      value: Math.max(summary.totalDQEntities - summary.healthy, 0),
      color: GREY,
    },
  ];
  const coverageData: PieSlice[] = [
    { name: 'Covered', value: summary.totalDQEntities, color: BLUE },
    {
      name: 'Uncovered',
      value: Math.max(summary.totalEntityCount - summary.totalDQEntities, 0),
      color: GREY,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="test-summary-panel">
      <SummaryCard
        data={testData}
        icon={<Activity className="size-4" />}
        iconColor={BLUE}
        percentage={pct(summary.success, summary.total)}
        showLegend
        title="Total Tests"
        value={summary.total}
      />
      <SummaryCard
        data={healthyData}
        icon={<HeartPulse className="size-4" />}
        iconColor={GREEN}
        percentage={pct(summary.healthy, summary.totalDQEntities)}
        title="Healthy Data Assets"
        value={summary.healthy}
      />
      <SummaryCard
        data={coverageData}
        icon={<Layers className="size-4" />}
        iconColor={BLUE}
        percentage={pct(summary.totalDQEntities, summary.totalEntityCount)}
        title="Data Assets Coverage"
        value={summary.totalDQEntities}
      />
    </div>
  );
}
