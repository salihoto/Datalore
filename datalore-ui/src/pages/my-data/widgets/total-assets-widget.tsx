import { BarChart3 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { searchQuery, totalHits } from '@/pages/my-data/api';

import { SortOption, WidgetCard, WidgetSkeleton } from './widget-card';

type RangeKey = 'last_7_days' | 'last_14_days';

const SORT_OPTIONS: SortOption[] = [
  { key: 'last_7_days', label: 'Last 7 Days' },
  { key: 'last_14_days', label: 'Last 14 Days' },
];

interface BucketRow {
  count: number;
  label: string;
}

const INDEX_ROWS: BucketRow[] = [
  { label: 'Tables', count: 0 },
  { label: 'Topics', count: 0 },
  { label: 'Dashboards', count: 0 },
  { label: 'Pipelines', count: 0 },
  { label: 'ML Models', count: 0 },
  { label: 'Containers', count: 0 },
  { label: 'Other', count: 0 },
];

const INDEX_KEYS: string[] = [
  'table_search_index',
  'topic_search_index',
  'dashboard_search_index',
  'pipeline_search_index',
  'mlmodel_search_index',
  'container_search_index',
];

async function countByIndex(index: string): Promise<number> {
  try {
    const r = await searchQuery({ index, size: 0 });

    return totalHits(r);
  } catch {
    return 0;
  }
}

export function TotalAssetsWidget() {
  const [total, setTotal] = useState<number | null>(null);
  const [rows, setRows] = useState<BucketRow[]>(INDEX_ROWS);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeKey>('last_7_days');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [totalAll, ...counts] = await Promise.all([
          searchQuery({ index: 'all', size: 0, query: '*' }).then(totalHits),
          ...INDEX_KEYS.map(countByIndex),
        ]);
        if (cancelled) return;
        const named = INDEX_KEYS.map((_, i) => ({
          label: INDEX_ROWS[i].label,
          count: counts[i] ?? 0,
        }));
        const knownSum = named.reduce((s, r) => s + r.count, 0);
        const other = Math.max(totalAll - knownSum, 0);
        setTotal(totalAll);
        setRows([...named, { label: 'Other', count: other }]);
      } catch {
        if (!cancelled) setTotal(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const max = Math.max(...rows.map((r) => r.count), 1);

  return (
    <WidgetCard
      icon={BarChart3}
      onSortChange={(k) => setRange(k as RangeKey)}
      selectedSort={range}
      sortOptions={SORT_OPTIONS}
      testId="total-assets-widget"
      title="Total Data Assets">
      {loading || total === null ? (
        <WidgetSkeleton rows={3} />
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {total.toLocaleString()}
            </span>
            <span className="text-muted-foreground text-xs">indexed</span>
          </div>
          <ul className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
            {rows
              .filter((r) => r.count > 0)
              .map((r) => {
                const widthPct = Math.max((r.count / max) * 100, 4);

                return (
                  <li
                    className="grid grid-cols-[5rem_1fr_auto] items-center gap-2 text-[11px]"
                    key={r.label}>
                    <span className="text-muted-foreground truncate">
                      {r.label}
                    </span>
                    <div className="bg-muted h-1.5 rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="tabular-nums">
                      {r.count.toLocaleString()}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </WidgetCard>
  );
}
