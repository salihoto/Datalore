import { Check, ChevronDown, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { FacetBucket, FacetField } from '@/pages/explore/api';

export interface FilterChipProps {
  buckets: FacetBucket[];
  field: FacetField;
  label: string;
  loading?: boolean;
  onChange: (values: string[]) => void;
  renderValue?: (key: string) => string;
  selected: string[];
}

function defaultRender(key: string): string {
  // For tag-style keys, show last segment (e.g. "Tier.Tier1" -> "Tier1")
  if (key.includes('.')) {
    const parts = key.split('.');

    return parts[parts.length - 1];
  }

  return key;
}

export function FilterChip({
  buckets,
  field,
  label,
  loading,
  onChange,
  renderValue = defaultRender,
  selected,
}: FilterChipProps) {
  const isActive = selected.length > 0;
  const summary =
    selected.length === 0
      ? null
      : selected.length === 1
        ? renderValue(selected[0])
        : `${selected.length} selected`;

  const toggle = (key: string) => {
    if (selected.includes(key)) {
      onChange(selected.filter((k) => k !== key));
    } else {
      onChange([...selected, key]);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn(
            'h-8 gap-1.5 rounded-full border-dashed px-3 text-xs font-medium',
            isActive &&
              'border-primary/60 bg-primary/5 text-primary border-solid'
          )}
          data-testid={`filter-chip-${field}`}
          size="sm"
          variant="outline">
          <span>{label}</span>
          {summary ? (
            <>
              <span className="bg-border h-3 w-px" />
              <span className="font-semibold">{summary}</span>
              {selected.length > 0 ? (
                <span
                  className="hover:bg-primary/10 -mr-1 ml-0.5 rounded p-0.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange([]);
                  }}
                  role="button">
                  <X className="size-3" />
                </span>
              ) : null}
            </>
          ) : (
            <ChevronDown className="size-3 opacity-60" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56 max-h-80 overflow-y-auto">
        <DropdownMenuLabel className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
          {label}
        </DropdownMenuLabel>
        {loading ? (
          <DropdownMenuItem disabled>Loading…</DropdownMenuItem>
        ) : buckets.length === 0 ? (
          <DropdownMenuItem disabled>No options</DropdownMenuItem>
        ) : (
          buckets.map((b) => (
            <DropdownMenuItem
              data-testid={`filter-option-${field}-${b.key}`}
              key={b.key}
              onSelect={(e) => {
                e.preventDefault();
                toggle(b.key);
              }}>
              <Check
                className={cn(
                  'size-3.5',
                  selected.includes(b.key) ? 'opacity-100' : 'opacity-0'
                )}
              />
              <span className="flex-1 truncate">{renderValue(b.key)}</span>
              <span className="text-muted-foreground text-[11px] tabular-nums">
                {b.count}
              </span>
            </DropdownMenuItem>
          ))
        )}
        {selected.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-muted-foreground text-xs"
              onSelect={() => onChange([])}>
              Clear filter
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
