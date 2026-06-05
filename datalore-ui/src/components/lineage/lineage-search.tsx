import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/components/ui/popover';
import { searchEntities, type SearchHit, type SearchSource } from '@/lib/api/search';
import {
  getEntityRoute,
  getEntityTypeIcon,
  getEntityTypeLabel,
} from '@/lib/entity/entity-icons';
import { cn } from '@/lib/utils';

export interface LineageSearchEntity {
  entityType: string;
  fqn: string;
  label: string;
}

interface Props {
  onSelect: (entity: LineageSearchEntity | null) => void;
  selected: LineageSearchEntity | null;
}

export function LineageSearch({ onSelect, selected }: Props) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<SearchHit<SearchSource>[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 200);

    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    searchEntities<SearchSource>({
      index: 'all',
      query: debounced,
      size: 12,
    })
      .then((res) => {
        if (!cancelled) setHits(res.hits.hits);
      })
      .catch(() => {
        if (!cancelled) setHits([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, debounced]);

  const placeholder = useMemo(
    () => (selected ? selected.label : 'Search entity to view lineage'),
    [selected]
  );

  const handleSelect = (hit: SearchHit<SearchSource>) => {
    const s = hit._source;
    const entityType = s.entityType ?? 'entity';
    const fqn = s.fullyQualifiedName;
    if (!fqn) return;
    onSelect({
      entityType,
      fqn,
      label: s.displayName ?? s.name ?? fqn,
    });
    setOpen(false);
    setQuery('');
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverAnchor asChild>
        <div className="relative max-w-md flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className={cn(
              'bg-card h-9 pl-9 pr-9 text-sm',
              selected && 'text-foreground'
            )}
            data-testid="lineage-search-input"
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            value={query}
          />
          {selected ? (
            <Button
              className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 size-7 -translate-y-1/2"
              onClick={() => {
                onSelect(null);
                setQuery('');
              }}
              size="icon"
              variant="ghost">
              <X className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[320px] p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}>
        <Command shouldFilter={false}>
          <CommandList>
            {loading ? (
              <div className="text-muted-foreground p-3 text-xs">
                Searching…
              </div>
            ) : hits.length === 0 ? (
              <CommandEmpty>No matching entity.</CommandEmpty>
            ) : (
              <CommandGroup>
                {hits.map((hit) => {
                  const s = hit._source;
                  const et = s.entityType ?? 'entity';
                  const Icon = getEntityTypeIcon(et);
                  const showRoute = getEntityRoute(et);
                  void showRoute;

                  return (
                    <CommandItem
                      key={hit._id}
                      onSelect={() => handleSelect(hit)}
                      value={`${hit._id}-${s.fullyQualifiedName ?? s.name}`}>
                      <Icon className="text-muted-foreground size-3.5 shrink-0" />
                      <div className="flex min-w-0 flex-col">
                        <span className="text-foreground truncate text-sm">
                          {s.displayName ?? s.name}
                        </span>
                        <span className="text-muted-foreground truncate text-[10px]">
                          {getEntityTypeLabel(et)} ·{' '}
                          {s.fullyQualifiedName ?? s.name}
                        </span>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
