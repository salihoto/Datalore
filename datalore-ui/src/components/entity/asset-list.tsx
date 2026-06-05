import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getEntityRoute,
  getEntityTypeIcon,
  getEntityTypeLabel,
} from '@/lib/entity/entity-icons';
import { searchEntities, SearchSource } from '@/lib/api/search';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 25;

interface Props {
  /**
   * must-clauses (AND). Example: `[{ match: { 'tags.tagFQN': 'PII.Sensitive' } }]`.
   * Prefer `match` for fully-qualified-name fields (analyzed). Use `term` only for exact-keyword fields.
   */
  filter?: object[];
  placeholder?: string;
  /**
   * should-clauses (OR). When provided, `minimum_should_match: 1` is set automatically.
   * Useful for "children of this entity" queries where a child could be referenced by
   * different fields (e.g., `parent.*` or `directory.*`).
   */
  shouldClauses?: object[];
}

interface AssetHit {
  description?: string;
  displayName?: string;
  entityType: string;
  fullyQualifiedName: string;
  id: string;
  name: string;
}

export function AssetList({ filter, placeholder, shouldClauses }: Props) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<AssetHit[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 250);

    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    setPage(0);
  }, [debounced]);

  const searchFilter = useMemo(() => {
    const bool: Record<string, unknown> = {};
    if (filter && filter.length > 0) bool.must = filter;
    if (shouldClauses && shouldClauses.length > 0) {
      bool.should = shouldClauses;
      bool.minimum_should_match = 1;
    }

    return { query: { bool } };
  }, [filter, shouldClauses]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await searchEntities<SearchSource>({
          filter: searchFilter,
          from: page * PAGE_SIZE,
          index: 'all',
          query: debounced,
          size: PAGE_SIZE,
        });
        if (cancelled) return;
        const t = res.hits.total;
        setTotal(typeof t === 'number' ? t : t?.value ?? 0);
        setItems(
          res.hits.hits.map((h) => {
            const s = h._source;

            return {
              description: s.description,
              displayName: s.displayName,
              entityType: s.entityType ?? 'entity',
              fullyQualifiedName: s.fullyQualifiedName ?? s.name ?? '',
              id: s.id ?? h._id,
              name: s.name ?? '',
            };
          })
        );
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
  }, [searchFilter, debounced, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Group by entity type for the summary chips
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const it of items) {
      counts[it.entityType] = (counts[it.entityType] ?? 0) + 1;
    }

    return counts;
  }, [items]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className="bg-card h-9 rounded-lg pl-9 text-sm"
            data-testid="asset-search"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder ?? 'Search assets'}
            value={query}
          />
        </div>
        <span className="text-muted-foreground text-xs">
          {loading ? 'Loading…' : `${total.toLocaleString()} total`}
        </span>
        {Object.entries(typeCounts).length > 0 ? (
          <div className="ml-auto flex flex-wrap items-center gap-1">
            {Object.entries(typeCounts).map(([et, n]) => {
              const Icon = getEntityTypeIcon(et);

              return (
                <Badge
                  className="gap-1 text-[10px] font-normal"
                  key={et}
                  variant="secondary">
                  <Icon className="size-3" />
                  {getEntityTypeLabel(et)} {n}
                </Badge>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="bg-card overflow-hidden rounded-xl border">
        {loading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="bg-muted h-12 w-full animate-pulse rounded" key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-muted-foreground p-8 text-center text-sm">
            No matching assets.
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((it) => {
              const Icon = getEntityTypeIcon(it.entityType);
              const route = getEntityRoute(it.entityType);
              const name = it.displayName ?? it.name;

              return (
                <li className="hover:bg-accent/30 transition-colors" key={it.id}>
                  <Link
                    className="flex items-start gap-3 px-4 py-3"
                    to={
                      route
                        ? `${route}/${encodeURIComponent(it.fullyQualifiedName)}`
                        : '#'
                    }>
                    <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
                      <Icon className="size-4" />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-primary truncate text-sm font-medium">
                          {name}
                        </span>
                        <Badge
                          className={cn(
                            'text-[10px] font-normal',
                            'text-muted-foreground border-muted-foreground/30'
                          )}
                          variant="outline">
                          {getEntityTypeLabel(it.entityType)}
                        </Badge>
                      </div>
                      <span className="text-muted-foreground truncate text-[11px]">
                        {it.fullyQualifiedName}
                      </span>
                      {it.description ? (
                        <p className="text-foreground/80 mt-1 line-clamp-2 text-xs">
                          {it.description}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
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
