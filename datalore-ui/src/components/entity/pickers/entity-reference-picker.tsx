import { Check, X } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  SearchIndex,
  searchEntities,
  SearchHit,
  SearchSource,
} from '@/lib/api/search';
import { cn } from '@/lib/utils';
import { EntityRef } from '@/pages/entity/api';

type AnyRef = EntityRef & { type: string };

function defaultBuildRef(hit: SearchHit<SearchSource>, fallbackType: string): AnyRef {
  const s = hit._source;

  return {
    deleted: false,
    displayName: s.displayName ?? s.name ?? '',
    fullyQualifiedName: s.fullyQualifiedName ?? s.name ?? '',
    id: s.id ?? hit._id,
    name: s.name ?? '',
    type: s.entityType ?? fallbackType,
  };
}

function inferType(hit: SearchHit<SearchSource>): string {
  if (hit._source.entityType) return hit._source.entityType;
  const idx = hit._index ?? '';
  if (idx.includes('user')) return 'user';
  if (idx.includes('team')) return 'team';
  if (idx.includes('domain')) return 'domain';
  if (idx.includes('data_product')) return 'dataProduct';

  return 'entity';
}

interface Props {
  children: ReactNode;
  defaultType?: string;
  emptyText?: string;
  filter?: object;
  multiSelect?: boolean;
  onSave: (refs: AnyRef[]) => Promise<void> | void;
  popoverAlign?: 'start' | 'center' | 'end';
  popoverWidth?: string;
  searchIndex: SearchIndex | SearchIndex[];
  selected: EntityRef[];
  title: string;
}

export function EntityReferencePicker({
  children,
  defaultType = 'entity',
  emptyText = 'No results found.',
  filter,
  multiSelect = true,
  onSave,
  popoverAlign = 'start',
  popoverWidth = 'w-80',
  searchIndex,
  selected,
  title,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit<SearchSource>[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);

  const initialSelected = useMemo<AnyRef[]>(
    () => selected.map((s) => ({ ...s, type: s.type ?? defaultType })),
    [selected, defaultType]
  );
  const [picked, setPicked] = useState<AnyRef[]>(initialSelected);

  useEffect(() => {
    if (open) {
      setPicked(initialSelected);
      setQuery('');
    }
  }, [open, initialSelected]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchEntities({
          filter,
          index: searchIndex,
          query,
          size: 25,
        });
        if (!cancelled) setHits(res.hits.hits);
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [open, query, searchIndex, filter]);

  const pickedIds = useMemo(() => new Set(picked.map((p) => p.id)), [picked]);

  const togglePick = (ref: AnyRef) => {
    if (multiSelect) {
      setPicked((prev) =>
        pickedIds.has(ref.id)
          ? prev.filter((p) => p.id !== ref.id)
          : [...prev, ref]
      );

      return;
    }
    setPicked([ref]);
  };

  const removePicked = (id: string) => {
    setPicked((prev) => prev.filter((p) => p.id !== id));
  };

  const commitSave = async (refs: AnyRef[]) => {
    setWorking(true);
    try {
      await onSave(refs);
      setOpen(false);
    } catch {
      /* surfaced upstream */
    } finally {
      setWorking(false);
    }
  };

  const handleApply = () => {
    void commitSave(picked);
  };

  const handleClear = () => {
    void commitSave([]);
  };

  const handleSingleSelect = (ref: AnyRef) => {
    void commitSave([ref]);
  };

  const visibleHits = useMemo(() => hits.slice(0, 25), [hits]);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align={popoverAlign}
        className={cn('p-0', popoverWidth)}>
        <div className="border-b px-3 py-2">
          <p className="text-xs font-semibold tracking-tight">{title}</p>
        </div>

        {multiSelect && picked.length > 0 ? (
          <div className="flex flex-wrap gap-1 border-b p-2">
            {picked.map((p) => (
              <span
                className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px]"
                key={p.id}>
                {p.displayName ?? p.name}
                <button
                  className="hover:text-foreground"
                  onClick={() => removePicked(p.id)}
                  type="button">
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <Command shouldFilter={false}>
          <CommandInput
            onValueChange={setQuery}
            placeholder="Search…"
            value={query}
          />
          <CommandList>
            {loading ? (
              <div className="text-muted-foreground p-3 text-xs">
                Searching…
              </div>
            ) : null}
            {!loading && visibleHits.length === 0 ? (
              <CommandEmpty>{emptyText}</CommandEmpty>
            ) : null}
            {!loading && visibleHits.length > 0 ? (
              <CommandGroup>
                {visibleHits.map((hit) => {
                  const ref = defaultBuildRef(hit, inferType(hit));
                  const isPicked = pickedIds.has(ref.id);

                  return (
                    <CommandItem
                      key={ref.id}
                      onSelect={() =>
                        multiSelect ? togglePick(ref) : handleSingleSelect(ref)
                      }
                      value={`${ref.id}-${ref.name}`}>
                      <Check
                        className={cn(
                          'size-3.5',
                          isPicked ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm">
                          {ref.displayName || ref.name}
                        </span>
                        {hit._source.fullyQualifiedName &&
                        hit._source.fullyQualifiedName !==
                          (ref.displayName || ref.name) ? (
                          <span className="text-muted-foreground truncate text-[10px]">
                            {hit._source.fullyQualifiedName}
                          </span>
                        ) : null}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>

        {multiSelect ? (
          <div className="flex items-center justify-between border-t px-2 py-2">
            <Button
              disabled={working || initialSelected.length === 0}
              onClick={handleClear}
              size="sm"
              variant="ghost">
              Clear
            </Button>
            <div className="flex items-center gap-1">
              <Button
                disabled={working}
                onClick={() => setOpen(false)}
                size="sm"
                variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={working}
                onClick={handleApply}
                size="sm">
                {working ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end border-t px-2 py-2">
            <Button
              disabled={working || initialSelected.length === 0}
              onClick={handleClear}
              size="sm"
              variant="ghost">
              Clear
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
