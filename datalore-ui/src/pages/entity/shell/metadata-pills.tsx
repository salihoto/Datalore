import { Pencil } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

interface MetadataPillProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  editable?: boolean;
  label: string;
  value?: React.ReactNode;
}

function hasValue(value: React.ReactNode): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.length > 0;

  return true;
}

const PILL_BASE =
  'flex min-w-[120px] flex-col gap-1 rounded-md px-2 py-1';
const LABEL_BASE =
  'text-muted-foreground text-[10px] font-semibold uppercase tracking-wider';
const VALUE_BASE = 'text-foreground truncate text-sm font-medium';

export const MetadataPill = React.forwardRef<
  HTMLButtonElement,
  MetadataPillProps
>(({ editable = true, label, value, ...rest }, ref) => {
  const shown = hasValue(value);
  const valueNode = shown ? <span className={VALUE_BASE}>{value}</span> : null;

  if (!editable) {
    return (
      <div
        className={PILL_BASE}
        data-testid={`pill-${label.toLowerCase()}`}>
        <span className={LABEL_BASE}>{label}</span>
        {valueNode}
      </div>
    );
  }

  return (
    <button
      className={cn(
        PILL_BASE,
        'group hover:bg-accent/40 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40'
      )}
      data-testid={`pill-${label.toLowerCase()}`}
      ref={ref}
      type="button"
      {...rest}>
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            LABEL_BASE,
            'decoration-muted-foreground/40 underline decoration-dotted underline-offset-4'
          )}>
          {label}
        </span>
        <Pencil className="text-muted-foreground/50 group-hover:text-muted-foreground size-2.5 transition-colors" />
      </span>
      {valueNode}
    </button>
  );
});
MetadataPill.displayName = 'MetadataPill';

export function MetadataPills({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-card flex flex-wrap items-stretch gap-6 rounded-xl border px-5 py-3">
      {children}
    </div>
  );
}
