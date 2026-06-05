import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Pencil,
  Search,
  Settings2,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Column } from '@/pages/entity/api';

function ColumnTypeBadge({ col }: { col: Column }) {
  const label = col.dataTypeDisplay ?? col.dataType;

  return (
    <code className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[11px]">
      {label}
    </code>
  );
}

function ColumnRow({
  column,
  depth = 0,
}: {
  column: Column;
  depth?: number;
}) {
  const [open, setOpen] = useState(false);
  const hasChildren = (column.children?.length ?? 0) > 0;

  return (
    <>
      <tr className="hover:bg-accent/30 transition-colors">
        <td className="border-b px-4 py-2.5 align-top">
          <div
            className="flex items-center gap-1.5"
            style={{ paddingLeft: `${depth * 20}px` }}>
            {hasChildren ? (
              <button
                aria-label="Toggle"
                className="hover:bg-accent text-muted-foreground/70 flex size-4 shrink-0 items-center justify-center rounded"
                onClick={() => setOpen((v) => !v)}
                type="button">
                {open ? (
                  <ChevronDown className="size-3" />
                ) : (
                  <ChevronRight className="size-3" />
                )}
              </button>
            ) : (
              <span className="size-4 shrink-0" />
            )}
            <a
              className="text-primary truncate text-sm font-medium hover:underline"
              href="#">
              {column.name}
            </a>
            {column.constraint ? (
              <Badge className="text-[10px]" variant="outline">
                {column.constraint}
              </Badge>
            ) : null}
          </div>
        </td>
        <td className="border-b px-4 py-2.5 align-top">
          <ColumnTypeBadge col={column} />
        </td>
        <td className="border-b px-4 py-2.5 align-top">
          {column.description ? (
            <p className="text-sm">{column.description}</p>
          ) : (
            <span className="text-muted-foreground/70 text-xs italic">
              No description
            </span>
          )}
        </td>
        <td className="border-b px-4 py-2.5 align-top">
          <div className="flex flex-wrap gap-1">
            {column.tags?.length ? (
              column.tags.map((t) => (
                <Badge
                  className="rounded-md text-[10px] font-normal"
                  key={t.tagFQN}
                  variant="secondary">
                  {t.tagFQN.split('.').slice(-1)[0]}
                </Badge>
              ))
            ) : (
              <Button
                className="text-primary hover:text-primary h-6 gap-1 px-1.5 text-xs"
                size="sm"
                variant="ghost">
                + Add
              </Button>
            )}
          </div>
        </td>
      </tr>
      {hasChildren && open
        ? column.children!.map((c) => (
            <ColumnRow column={c} depth={depth + 1} key={c.name} />
          ))
        : null}
    </>
  );
}

export function ColumnsTab({ columns }: { columns: Column[] }) {
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let list = columns;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description?.toLowerCase().includes(q)
      );
    }
    list = [...list].sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );

    return list;
  }, [columns, query, sortAsc]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className="bg-card h-9 rounded-lg pl-9 text-sm"
            data-testid="column-search"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find in table"
            value={query}
          />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            className="h-8 gap-1.5"
            onClick={() => setSortAsc((v) => !v)}
            size="sm"
            variant="ghost">
            <ArrowUpDown className="size-3.5" />
            Sort
          </Button>
          <Button className="h-8 gap-1.5" size="sm" variant="ghost">
            <Pencil className="size-3.5" />
            Edit
          </Button>
          <Button className="h-8 gap-1.5" size="sm" variant="ghost">
            <Settings2 className="size-3.5" />
            Customize
          </Button>
        </div>
      </div>

      <div className="bg-card overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr
              className={cn(
                'bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide'
              )}>
              <th className="border-b px-4 py-2.5">Name</th>
              <th className="border-b px-4 py-2.5">Type</th>
              <th className="border-b px-4 py-2.5">Description</th>
              <th className="border-b px-4 py-2.5">Tags</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  className="text-muted-foreground px-4 py-8 text-center text-sm"
                  colSpan={4}>
                  No columns match your search.
                </td>
              </tr>
            ) : (
              filtered.map((c) => <ColumnRow column={c} key={c.name} />)
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
