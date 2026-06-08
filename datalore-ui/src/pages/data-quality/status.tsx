import { cn } from '@/lib/utils';

import type { TestCaseStatus } from './api';

export const STATUS_COLORS: Record<string, string> = {
  Success: '#48ca9e',
  Failed: '#f24822',
  Aborted: '#ffbe0e',
  Queued: '#94a3b8',
};

const BADGE_CLASSES: Record<string, string> = {
  Success:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400',
  Failed:
    'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400',
  Aborted:
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400',
  Queued:
    'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-400',
};

export function StatusBadge({
  status,
  className,
}: {
  status?: TestCaseStatus | string;
  className?: string;
}) {
  if (!status) {
    return <span className="text-muted-foreground text-xs">--</span>;
  }
  const dot = STATUS_COLORS[status] ?? STATUS_COLORS.Queued;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        BADGE_CLASSES[status] ?? BADGE_CLASSES.Queued,
        className
      )}
      data-testid={`status-badge-${status}`}>
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ backgroundColor: dot }}
      />
      {status}
    </span>
  );
}
