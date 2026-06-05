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
import { searchEntities, SearchHit, SearchSource } from '@/lib/api/search';
import { cn } from '@/lib/utils';
import { TagLabel } from '@/pages/entity/api';

export type TagSource = 'Classification' | 'Glossary';

interface Props {
  children: ReactNode;
  classificationName?: string;
  emptyText?: string;
  excludeFqnPrefixes?: string[];
  multiSelect?: boolean;
  onSave: (labels: TagLabel[]) => Promise<void> | void;
  popoverAlign?: 'start' | 'center' | 'end';
  popoverWidth?: string;
  selected: TagLabel[];
  source: TagSource;
  title: string;
}

function hitToTagFqn(hit: SearchHit<SearchSource>): string | null {
  return hit._source.fullyQualifiedName ?? null;
}

function makeLabel(tagFqn: string, source: TagSource): TagLabel {
  return {
    labelType: 'Manual',
    source,
    state: 'Confirmed',
    tagFQN: tagFqn,
  };
}

export function TagPicker({
  children,
  classificationName,
  emptyText = 'No tags found.',
  excludeFqnPrefixes,
  multiSelect = true,
  onSave,
  popoverAlign = 'start',
  popoverWidth = 'w-80',
  selected,
  source,
  title,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit<SearchSource>[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);

  const [picked, setPicked] = useState<TagLabel[]>(selected);

  const index = source === 'Classification' ? 'tag' : 'glossaryTerm';

  const filter = useMemo(() => {
    const must: object[] = [{ term: { disabled: 'false' } }];
    if (classificationName) {
      must.push({
        term: { 'classification.name.keyword': classificationName },
      });
    }
    const mustNot: object[] = (excludeFqnPrefixes ?? []).map((p) => ({
      prefix: { fullyQualifiedName: p },
    }));

    return { query: { bool: { must, must_not: mustNot } } };
  }, [classificationName, excludeFqnPrefixes]);

  useEffect(() => {
    if (open) {
      setPicked(selected);
      setQuery('');
    }
  }, [open, selected]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchEntities({
          filter,
          index,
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
  }, [open, query, index, filter]);

  const pickedFqns = useMemo(
    () => new Set(picked.map((p) => p.tagFQN)),
    [picked]
  );

  const togglePick = (tagFqn: string) => {
    if (multiSelect) {
      setPicked((prev) =>
        pickedFqns.has(tagFqn)
          ? prev.filter((p) => p.tagFQN !== tagFqn)
          : [...prev, makeLabel(tagFqn, source)]
      );

      return;
    }
    setPicked([makeLabel(tagFqn, source)]);
  };

  const removePicked = (tagFqn: string) => {
    setPicked((prev) => prev.filter((p) => p.tagFQN !== tagFqn));
  };

  const commitSave = async (labels: TagLabel[]) => {
    setWorking(true);
    try {
      await onSave(labels);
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

  const handleSingleSelect = (tagFqn: string) => {
    void commitSave([makeLabel(tagFqn, source)]);
  };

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
                key={p.tagFQN}>
                {p.tagFQN}
                <button
                  className="hover:text-foreground"
                  onClick={() => removePicked(p.tagFQN)}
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
            {!loading && hits.length === 0 ? (
              <CommandEmpty>{emptyText}</CommandEmpty>
            ) : null}
            {!loading && hits.length > 0 ? (
              <CommandGroup>
                {hits.map((hit) => {
                  const fqn = hitToTagFqn(hit);
                  if (!fqn) return null;
                  const isPicked = pickedFqns.has(fqn);

                  return (
                    <CommandItem
                      key={hit._id}
                      onSelect={() =>
                        multiSelect ? togglePick(fqn) : handleSingleSelect(fqn)
                      }
                      value={`${hit._id}-${fqn}`}>
                      <Check
                        className={cn(
                          'size-3.5',
                          isPicked ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <span className="truncate text-sm">{fqn}</span>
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
              disabled={working || selected.length === 0}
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
              <Button disabled={working} onClick={handleApply} size="sm">
                {working ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end border-t px-2 py-2">
            <Button
              disabled={working || selected.length === 0}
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
