import { PieChart } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { fetchServiceTypeCounts, ServiceBucket } from '@/pages/my-data/api';
import { getServiceIcon, getServiceLabel } from '@/lib/services/service-icons';

import { SortOption, WidgetCard, WidgetEmpty, WidgetSkeleton } from './widget-card';

type SortKey = 'a-to-z' | 'z-to-a' | 'high-to-low' | 'low-to-high';

const SORT_OPTIONS: SortOption[] = [
  { key: 'high-to-low', label: 'High to Low' },
  { key: 'low-to-high', label: 'Low to High' },
  { key: 'a-to-z', label: 'A to Z' },
  { key: 'z-to-a', label: 'Z to A' },
];

function applySort(items: ServiceBucket[], key: SortKey): ServiceBucket[] {
  const sorted = [...items];
  switch (key) {
    case 'a-to-z':
      sorted.sort((a, b) =>
        getServiceLabel(a.key).localeCompare(getServiceLabel(b.key))
      );
      break;
    case 'z-to-a':
      sorted.sort((a, b) =>
        getServiceLabel(b.key).localeCompare(getServiceLabel(a.key))
      );
      break;
    case 'high-to-low':
      sorted.sort((a, b) => b.count - a.count);
      break;
    case 'low-to-high':
      sorted.sort((a, b) => a.count - b.count);
      break;
  }

  return sorted;
}

function ServiceLogo({ serviceType }: { serviceType: string }) {
  const icon = getServiceIcon(serviceType);
  const label = getServiceLabel(serviceType);

  if (icon) {
    return (
      <div className="bg-card flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border p-1.5">
        <img
          alt={label}
          className="size-full object-contain"
          loading="lazy"
          src={icon}
        />
      </div>
    );
  }

  return (
    <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
      {label.charAt(0).toUpperCase()}
    </div>
  );
}

export function DataAssetsWidget() {
  const [buckets, setBuckets] = useState<ServiceBucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<SortKey>('high-to-low');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const list = await fetchServiceTypeCounts();
        if (cancelled) return;
        setBuckets(list);
      } catch {
        if (!cancelled) setBuckets([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const sorted = useMemo(() => applySort(buckets, sort), [buckets, sort]);

  return (
    <WidgetCard
      icon={PieChart}
      moreLink="/explore"
      onSortChange={(k) => setSort(k as SortKey)}
      selectedSort={sort}
      sortOptions={SORT_OPTIONS}
      testId="data-assets-widget"
      title="Data Assets"
      titleLink="/explore">
      {loading ? (
        <WidgetSkeleton rows={5} />
      ) : sorted.length === 0 ? (
        <WidgetEmpty message="No data services yet." />
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto">
          {sorted.map((s) => (
            <div
              className="hover:bg-accent/40 flex items-center gap-2.5 rounded-md px-2 py-2 transition-colors"
              key={s.key}>
              <ServiceLogo serviceType={s.key} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium">
                  {getServiceLabel(s.key)}
                </div>
                <div className="text-muted-foreground text-[11px] tabular-nums">
                  {s.count.toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}
