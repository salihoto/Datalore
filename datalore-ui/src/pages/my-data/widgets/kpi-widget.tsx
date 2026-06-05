import { Target } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { KpiResult, listKpis } from '@/pages/my-data/api';

import { WidgetCard, WidgetEmpty, WidgetSkeleton } from './widget-card';

function statusFor(kpi: KpiResult): 'active' | 'upcoming' | 'ended' {
  const now = Date.now();
  if (kpi.endDate && kpi.endDate < now) return 'ended';
  if (kpi.startDate && kpi.startDate > now) return 'upcoming';

  return 'active';
}

const STATUS_VARIANT: Record<
  ReturnType<typeof statusFor>,
  'default' | 'secondary' | 'outline'
> = {
  active: 'default',
  upcoming: 'secondary',
  ended: 'outline',
};

export function KpiWidget() {
  const [kpis, setKpis] = useState<KpiResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await listKpis();
        if (cancelled) return;
        setKpis(res.data ?? []);
      } catch {
        if (!cancelled) setKpis([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <WidgetCard
      icon={Target}
      testId="kpi-widget"
      title="KPIs"
      description="Active goals on your data platform">
      {loading ? (
        <WidgetSkeleton rows={4} />
      ) : kpis.length === 0 ? (
        <WidgetEmpty message="No KPIs configured." />
      ) : (
        <ul className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
          {kpis.slice(0, 6).map((k) => {
            const status = statusFor(k);

            return (
              <li
                className="hover:bg-accent/60 flex items-center justify-between rounded-md px-2 py-1.5"
                key={k.id}>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {k.displayName ?? k.name}
                  </div>
                  <div className="text-muted-foreground text-[11px]">
                    {k.metricType ?? 'metric'}
                    {k.targetValue ? ` · target ${k.targetValue}` : ''}
                  </div>
                </div>
                <Badge
                  className="text-[10px] capitalize"
                  variant={STATUS_VARIANT[status]}>
                  {status}
                </Badge>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
