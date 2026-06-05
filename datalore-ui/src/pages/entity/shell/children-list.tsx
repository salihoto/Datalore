import { Search, Settings2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ChildListItem, searchChildren } from '@/pages/entity/api';

interface Props {
  detailLinkBase: string; // e.g. /table, /databaseSchema
  emptyMessage?: string;
  entityType: string; // e.g. 'table', 'databaseSchema'
  parentField: string; // e.g. 'database.name.keyword'
  parentValue: string;
  placeholder?: string;
}

const PAGE_SIZE = 25;

export function ChildrenList({
  detailLinkBase,
  emptyMessage,
  entityType,
  parentField,
  parentValue,
  placeholder,
}: Props) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ChildListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [showDeleted, setShowDeleted] = useState(false);
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 250);

    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    setPage(0);
  }, [debounced]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const r = await searchChildren({
          entityType,
          parentField,
          parentValue,
          query: debounced,
          from: page * PAGE_SIZE,
          size: PAGE_SIZE,
        });
        if (!cancelled) {
          setItems(r.items);
          setTotal(r.total);
        }
      } catch {
        if (!cancelled) {
          setItems([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [entityType, parentField, parentValue, debounced, page]);

  const totalPages = useMemo(() => Math.ceil(total / PAGE_SIZE), [total]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className="bg-card h-9 rounded-lg pl-9 text-sm"
            data-testid="children-search"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder ?? 'Search'}
            value={query}
          />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <input
              checked={showDeleted}
              className="size-3"
              onChange={(e) => setShowDeleted(e.target.checked)}
              type="checkbox"
            />
            Deleted
          </label>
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
              <th className="border-b px-4 py-2.5">Description</th>
              <th className="border-b px-4 py-2.5 w-40">Owners</th>
              <th className="border-b px-4 py-2.5 w-32">Tags</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td className="border-b px-4 py-2.5" colSpan={4}>
                    <div className="bg-muted h-5 w-full animate-pulse rounded" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td
                  className="text-muted-foreground px-4 py-8 text-center text-sm"
                  colSpan={4}>
                  {emptyMessage ?? 'No matching items.'}
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr className="hover:bg-accent/30 transition-colors" key={it.id}>
                  <td className="border-b px-4 py-2.5">
                    <Link
                      className="text-primary text-sm font-medium hover:underline"
                      to={`${detailLinkBase}/${encodeURIComponent(
                        it.fullyQualifiedName
                      )}`}>
                      {it.displayName ?? it.name}
                    </Link>
                  </td>
                  <td className="border-b px-4 py-2.5">
                    {it.description ? (
                      <p className="text-sm leading-snug line-clamp-2">
                        {it.description}
                      </p>
                    ) : (
                      <span className="text-muted-foreground/70 text-xs italic">
                        No description
                      </span>
                    )}
                  </td>
                  <td className="border-b px-4 py-2.5">
                    {it.owners?.length ? (
                      <span className="text-foreground text-xs">
                        {it.owners
                          .map((o) => o.displayName ?? o.name)
                          .join(', ')}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/70 text-xs">
                        No Owners
                      </span>
                    )}
                  </td>
                  <td className="border-b px-4 py-2.5">
                    {it.tags?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {it.tags.slice(0, 2).map((t) => (
                          <Badge
                            className="text-[10px] font-normal"
                            key={t.tagFQN}
                            variant="secondary">
                            {t.tagFQN.split('.').slice(-1)[0]}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground/70 text-xs">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(p - 1, 0))}
            size="sm"
            variant="outline">
            Previous
          </Button>
          <span className="text-muted-foreground text-xs">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
            size="sm"
            variant="outline">
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
