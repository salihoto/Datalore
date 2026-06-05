import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ExploreSearchResult,
  fetchEntityTypeCounts,
  searchAssets,
  SelectedFilters,
  SORT_OPTIONS,
} from '@/pages/explore/api';
import { AssetCard } from '@/pages/explore/asset-card';
import { AssetPreview } from '@/pages/explore/asset-preview';
import { ExploreFilters } from '@/pages/explore/explore-filters';
import { ExploreSelection, ExploreTree } from '@/pages/explore/explore-tree';
import { ExploreToolbar } from '@/pages/explore/explore-toolbar';
import { ALL_CATEGORY } from '@/pages/explore/types';
import { SearchHit } from '@/pages/my-data/api';

const INITIAL_SELECTION: ExploreSelection = {
  key: ALL_CATEGORY.key,
  label: ALL_CATEGORY.label,
  entityTypes: ALL_CATEGORY.entityTypes,
  extraFilters: {},
};

const PAGE_SIZE = 24;

export function ExplorePage() {
  const [selection, setSelection] = useState<ExploreSelection>(INITIAL_SELECTION);
  const [query, setQuery] = useState('');
  const [queryDebounced, setQueryDebounced] = useState('');
  const [filters, setFilters] = useState<SelectedFilters>({});
  const [sortKey, setSortKey] = useState<string>(SORT_OPTIONS[1].key); // Last Updated default
  const [showDeleted, setShowDeleted] = useState(false);
  const [selectedHit, setSelectedHit] = useState<SearchHit | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [countsLoading, setCountsLoading] = useState(true);
  const [results, setResults] = useState<ExploreSearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const map = await fetchEntityTypeCounts();
        if (!cancelled) setCounts(map);
      } catch {
        if (!cancelled) setCounts({});
      } finally {
        if (!cancelled) setCountsLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setQueryDebounced(query.trim()), 250);

    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    setPage(0);
  }, [selection.key, queryDebounced, filters, sortKey, showDeleted]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const sort =
          SORT_OPTIONS.find((o) => o.key === sortKey) ?? SORT_OPTIONS[1];
        const r = await searchAssets({
          entityTypes: selection.entityTypes,
          query: queryDebounced || '*',
          filters: { ...selection.extraFilters, ...filters },
          deleted: showDeleted,
          sortField: sort.field,
          sortOrder: sort.order,
          from: page * PAGE_SIZE,
          size: PAGE_SIZE,
        });
        if (!cancelled) {
          setResults(r);
          setSelectedHit((prev) => {
            if (prev && r.hits.some((h) => h._id === prev._id)) return prev;

            return r.hits[0] ?? null;
          });
        }
      } catch {
        if (!cancelled)
          setResults({ hits: [], total: 0, aggregations: {} });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [selection.key, queryDebounced, filters, sortKey, showDeleted, page]);

  const totalPages = useMemo(
    () => (results ? Math.ceil(results.total / PAGE_SIZE) : 0),
    [results]
  );

  const activeFilterCount = Object.values(filters).reduce(
    (sum, arr) => sum + (arr?.length ?? 0),
    0
  );

  return (
    <div className="-mx-8 -my-8 grid h-[calc(100vh-4rem)] grid-cols-[300px_1fr_360px] overflow-hidden bg-background">
      <aside className="bg-background flex min-h-0 flex-col border-r">
        <ExploreTree
          counts={counts}
          loading={countsLoading}
          onSelect={setSelection}
          selectedKey={selection.key}
        />
      </aside>

      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="flex flex-col gap-3 border-b px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <h1 className="text-foreground text-xl font-semibold tracking-tight">
                {selection.label}
              </h1>
              <p className="text-muted-foreground text-xs">
                {loading
                  ? 'Loading…'
                  : `${results?.total.toLocaleString() ?? 0} results`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 ? (
                <Button
                  className="text-muted-foreground gap-1.5"
                  onClick={() => setFilters({})}
                  size="sm"
                  variant="ghost">
                  <X className="size-3.5" />
                  Clear {activeFilterCount} filter
                  {activeFilterCount > 1 ? 's' : ''}
                </Button>
              ) : null}
              <ExploreToolbar
                deleted={showDeleted}
                onDeletedChange={setShowDeleted}
                onSortChange={setSortKey}
                sortKey={sortKey}
              />
            </div>
          </div>

          <div className="relative max-w-xl">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="bg-card h-9 rounded-lg pl-9 text-sm"
              data-testid="explore-search"
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${selection.label.toLowerCase()}…`}
              value={query}
            />
          </div>

          <ExploreFilters
            aggregations={results?.aggregations ?? {}}
            loading={loading && !results}
            onChange={setFilters}
            selected={filters}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading && !results ? (
            <ul className="flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <li
                  className="bg-muted/40 h-20 animate-pulse rounded-xl"
                  key={i}
                />
              ))}
            </ul>
          ) : results && results.hits.length > 0 ? (
            <>
              <ul className="flex flex-col gap-2">
                {results.hits.map((h) => (
                  <li key={h._id}>
                    <AssetCard
                      hit={h}
                      onSelect={() => setSelectedHit(h)}
                      selected={selectedHit?._id === h._id}
                    />
                  </li>
                ))}
              </ul>
              {totalPages > 1 ? (
                <div className="mt-4 flex items-center justify-center gap-2">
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
                    onClick={() =>
                      setPage((p) => Math.min(p + 1, totalPages - 1))
                    }
                    size="sm"
                    variant="outline">
                    Next
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="text-muted-foreground flex h-60 flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm font-medium">No assets found</p>
              <p className="text-xs">Try a different category or search.</p>
            </div>
          )}
        </div>
      </section>

      <aside className="bg-background flex flex-col border-l">
        <AssetPreview
          hit={selectedHit}
          onClose={() => setSelectedHit(null)}
        />
      </aside>
    </div>
  );
}
