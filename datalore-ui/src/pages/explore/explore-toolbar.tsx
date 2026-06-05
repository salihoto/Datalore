import { ArrowDownUp, Check, ChevronDown, Download, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { SORT_OPTIONS, SortOption } from '@/pages/explore/api';

interface Props {
  deleted: boolean;
  onDeletedChange: (next: boolean) => void;
  onExport?: () => void;
  onSortChange: (key: string) => void;
  sortKey: string;
}

export function ExploreToolbar({
  deleted,
  onDeletedChange,
  onExport,
  onSortChange,
  sortKey,
}: Props) {
  const activeSort: SortOption =
    SORT_OPTIONS.find((o) => o.key === sortKey) ?? SORT_OPTIONS[0];

  return (
    <div className="flex items-center gap-2">
      <Button
        className="text-muted-foreground hover:text-foreground h-8 gap-1.5"
        data-testid="export-button"
        onClick={onExport}
        size="sm"
        variant="ghost">
        <Download className="size-3.5" />
        Export
      </Button>

      <button
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
          deleted
            ? 'border-destructive/40 bg-destructive/5 text-destructive'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground border-dashed'
        )}
        data-testid="deleted-toggle"
        onClick={() => onDeletedChange(!deleted)}
        type="button">
        <Trash2 className="size-3.5" />
        Deleted
        <span
          className={cn(
            'ml-0.5 rounded px-1 py-[1px] text-[10px] font-semibold',
            deleted ? 'bg-destructive/15' : 'bg-muted'
          )}>
          {deleted ? 'on' : 'off'}
        </span>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            className="h-8 gap-1.5"
            data-testid="sort-dropdown"
            size="sm"
            variant="outline">
            <ArrowDownUp className="size-3.5" />
            {activeSort.label}
            <ChevronDown className="size-3 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
            Sort by
          </DropdownMenuLabel>
          {SORT_OPTIONS.map((opt) => (
            <DropdownMenuItem
              data-testid={`sort-option-${opt.key}`}
              key={opt.key}
              onSelect={() => onSortChange(opt.key)}>
              <Check
                className={cn(
                  'size-3.5',
                  opt.key === sortKey ? 'opacity-100' : 'opacity-0'
                )}
              />
              {opt.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
