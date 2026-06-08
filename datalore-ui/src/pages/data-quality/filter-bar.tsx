import { Calendar, Check, ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { listTagsByClassification } from '@/lib/api/tags';
import { SearchIndex, searchEntities } from '@/lib/api/search';
import { cn } from '@/lib/utils';

export interface FilterOption {
  key: string;
  label: string;
  sub?: string;
}

type Loader = (search: string) => Promise<FilterOption[]>;

function FilterDropdown({
  label,
  loader,
  selected,
  onChange,
}: {
  label: string;
  loader: Loader;
  selected: FilterOption[];
  onChange: (next: FilterOption[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<FilterOption[]>([]);
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const id = ++reqId.current;
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const opts = await loader(search.trim());
        if (reqId.current === id) setOptions(opts);
      } catch {
        if (reqId.current === id) setOptions([]);
      } finally {
        if (reqId.current === id) setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(t);
  }, [open, search, loader]);

  const toggle = (opt: FilterOption) => {
    const exists = selected.some((s) => s.key === opt.key);
    onChange(exists ? selected.filter((s) => s.key !== opt.key) : [...selected, opt]);
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'flex h-8 items-center gap-1 rounded-md px-2 text-sm font-medium',
            selected.length > 0 ? 'text-primary' : 'text-foreground hover:text-foreground'
          )}
          data-testid={`filter-${label.toLowerCase().replace(/\s+/g, '-')}`}
          type="button">
          {label}
          {selected.length > 0 ? (
            <span className="bg-primary/15 text-primary ml-0.5 rounded px-1 text-[11px] tabular-nums">
              {selected.length}
            </span>
          ) : null}
          <ChevronDown className="text-muted-foreground size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        <Command shouldFilter={false}>
          <CommandInput
            onValueChange={setSearch}
            placeholder={`Search ${label.toLowerCase()}…`}
            value={search}
          />
          <CommandList>
            {loading ? (
              <div className="text-muted-foreground p-3 text-center text-xs">Loading…</div>
            ) : (
              <CommandEmpty>No results.</CommandEmpty>
            )}
            <CommandGroup>
              {options.map((opt) => {
                const isSel = selected.some((s) => s.key === opt.key);

                return (
                  <CommandItem key={opt.key} onSelect={() => toggle(opt)} value={opt.key}>
                    <Check
                      className={cn('mr-2 size-4', isSel ? 'opacity-100' : 'opacity-0')}
                    />
                    <span className="flex flex-col">
                      <span className="text-sm">{opt.label}</span>
                      {opt.sub ? (
                        <span className="text-muted-foreground text-[11px]">{opt.sub}</span>
                      ) : null}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const tagLoader =
  (classification: string): Loader =>
  async () => {
    const res = await listTagsByClassification(classification);

    return res.data.map((t) => ({ key: t.fullyQualifiedName, label: t.displayName || t.name }));
  };

const searchLoader =
  (index: SearchIndex): Loader =>
  async (search) => {
    const res = await searchEntities({ index, query: search, size: 25 });

    return res.hits.hits.map((h) => ({
      key: h._source.fullyQualifiedName ?? h._id,
      label: h._source.displayName || h._source.name || h._source.fullyQualifiedName || h._id,
      sub: h._source.fullyQualifiedName,
    }));
  };

const ownerLoader: Loader = async (search) => {
  const res = await searchEntities({ index: ['user', 'team'], query: search, size: 25 });

  return res.hits.hits.map((h) => ({
    key: h._source.name ?? h._source.fullyQualifiedName ?? h._id,
    label: h._source.displayName || h._source.name || h._id,
    sub: h._source.entityType,
  }));
};

export interface DashboardFilterSelections {
  owner: FilterOption[];
  tier: FilterOption[];
  certification: FilterOption[];
  tag: FilterOption[];
  glossaryTerm: FilterOption[];
  dataProduct: FilterOption[];
}

export const EMPTY_SELECTIONS: DashboardFilterSelections = {
  owner: [],
  tier: [],
  certification: [],
  tag: [],
  glossaryTerm: [],
  dataProduct: [],
};

const DATE_PRESETS = [
  { key: 7, label: 'Last 7 days' },
  { key: 14, label: 'Last 14 days' },
  { key: 30, label: 'Last 30 days' },
  { key: 60, label: 'Last 60 days' },
  { key: 90, label: 'Last 90 days' },
];

function formatRange(startTs: number, endTs: number): string {
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return `${fmt(startTs)} - ${fmt(endTs)}`;
}

export function DashboardFilterBar({
  selections,
  onSelectionsChange,
  days,
  onDaysChange,
  startTs,
  endTs,
}: {
  selections: DashboardFilterSelections;
  onSelectionsChange: (next: DashboardFilterSelections) => void;
  days: number;
  onDaysChange: (days: number) => void;
  startTs: number;
  endTs: number;
}) {
  const tierLoader = useMemo(() => tagLoader('Tier'), []);
  const certLoader = useMemo(() => tagLoader('Certification'), []);
  const tagSearch = useMemo(() => searchLoader('tag'), []);
  const glossarySearch = useMemo(() => searchLoader('glossaryTerm'), []);
  const dataProductSearch = useMemo(() => searchLoader('dataProduct'), []);

  const set = (key: keyof DashboardFilterSelections) => (next: FilterOption[]) =>
    onSelectionsChange({ ...selections, [key]: next });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1">
        <FilterDropdown
          label="Owner"
          loader={ownerLoader}
          onChange={set('owner')}
          selected={selections.owner}
        />
        <FilterDropdown
          label="Tier"
          loader={tierLoader}
          onChange={set('tier')}
          selected={selections.tier}
        />
        <FilterDropdown
          label="Certification"
          loader={certLoader}
          onChange={set('certification')}
          selected={selections.certification}
        />
        <FilterDropdown
          label="Tag"
          loader={tagSearch}
          onChange={set('tag')}
          selected={selections.tag}
        />
        <FilterDropdown
          label="Glossary Term"
          loader={glossarySearch}
          onChange={set('glossaryTerm')}
          selected={selections.glossaryTerm}
        />
        <FilterDropdown
          label="Data Product"
          loader={dataProductSearch}
          onChange={set('dataProduct')}
          selected={selections.dataProduct}
        />
      </div>

      <div className="flex items-center gap-3">
        <span className="text-muted-foreground text-xs">{formatRange(startTs, endTs)}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="bg-card hover:bg-accent flex h-8 items-center gap-2 rounded-md border px-2.5 text-sm font-medium"
              data-testid="date-range-menu"
              type="button">
              <Calendar className="size-3.5" />
              {DATE_PRESETS.find((p) => p.key === days)?.label}
              <ChevronDown className="text-muted-foreground size-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {DATE_PRESETS.map((p) => (
              <DropdownMenuItem key={p.key} onClick={() => onDaysChange(p.key)}>
                {p.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
