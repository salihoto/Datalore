import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { listTagsByClassification } from '@/lib/api/tags';
import { searchEntities } from '@/lib/api/search';
import { cn } from '@/lib/utils';

export interface Opt {
  value: string;
  label: string;
  sub?: string;
}

export const TC_FILTERS = [
  { key: 'table', label: 'Table' },
  { key: 'platform', label: 'Platform' },
  { key: 'type', label: 'Type' },
  { key: 'status', label: 'Status' },
  { key: 'lastRun', label: 'Last Run' },
  { key: 'tier', label: 'Tier' },
  { key: 'tags', label: 'Tags' },
  { key: 'service', label: 'Service' },
  { key: 'dimension', label: 'Dimension' },
] as const;

export type TcFilterKey = (typeof TC_FILTERS)[number]['key'];

export const DEFAULT_FILTERS: TcFilterKey[] = ['status', 'type', 'table', 'tags'];

const TYPE_OPTIONS: Opt[] = [
  { value: 'all', label: 'All' },
  { value: 'table', label: 'Table' },
  { value: 'column', label: 'Column' },
];
const STATUS_OPTIONS: Opt[] = [
  { value: '', label: 'All' },
  { value: 'Success', label: 'Success' },
  { value: 'Failed', label: 'Failed' },
  { value: 'Aborted', label: 'Aborted' },
  { value: 'Queued', label: 'Queued' },
];
const PLATFORM_OPTIONS: Opt[] = [
  'dbt',
  'Deequ',
  'GreatExpectations',
  'OpenMetadata',
  'Other',
  'Soda',
].map((v) => ({ value: v, label: v }));
const DIMENSION_OPTIONS: Opt[] = [
  'Accuracy',
  'Completeness',
  'Consistency',
  'Integrity',
  'NoDimension',
  'SQL',
  'Uniqueness',
  'Validity',
].map((v) => ({ value: v, label: v === 'NoDimension' ? 'No Dimension' : v }));
const LAST_RUN_OPTIONS: Opt[] = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '60', label: 'Last 60 days' },
];

type Loader = (search: string) => Promise<Opt[]>;

const tableLoader: Loader = async (s) => {
  const r = await searchEntities({ index: 'table', query: s, size: 25 });

  return r.hits.hits.map((h) => ({
    value: h._source.fullyQualifiedName ?? h._id,
    label: h._source.displayName || h._source.name || h._id,
    sub: h._source.fullyQualifiedName,
  }));
};
const serviceLoader: Loader = async (s) => {
  const r = await searchEntities({ index: 'database', query: s, size: 25 });

  return r.hits.hits.map((h) => ({
    value: h._source.name ?? h._id,
    label: h._source.displayName || h._source.name || h._id,
    sub: h._source.fullyQualifiedName,
  }));
};
const tagLoader: Loader = async (s) => {
  const r = await searchEntities({ index: 'tag', query: s, size: 25 });

  return r.hits.hits
    .filter((h) => h._source.classification?.name !== 'Tier')
    .map((h) => ({
      value: h._source.fullyQualifiedName ?? h._id,
      label: h._source.name || h._id,
      sub: h._source.fullyQualifiedName,
    }));
};
const tierLoader: Loader = async () => {
  const r = await listTagsByClassification('Tier');

  return r.data.map((t) => ({ value: t.fullyQualifiedName, label: t.displayName || t.name }));
};

function LabeledSelect({
  label,
  value,
  options,
  loader,
  multiple,
  searchable,
  onChange,
  width = 'w-44',
}: {
  label: string;
  value: string[];
  options?: Opt[];
  loader?: Loader;
  multiple?: boolean;
  searchable?: boolean;
  onChange: (next: string[]) => void;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState<Opt[]>(options ?? []);
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    if (!loader || !open) return;
    const id = ++reqId.current;
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const opts = await loader(search.trim());
        if (reqId.current === id) setLoaded(opts);
      } catch {
        if (reqId.current === id) setLoaded([]);
      } finally {
        if (reqId.current === id) setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(t);
  }, [open, search, loader]);

  const opts = options ?? loaded;
  const selectedLabels = value
    .map((v) => opts.find((o) => o.value === v)?.label ?? v)
    .filter(Boolean);

  const toggle = (v: string) => {
    if (multiple) {
      onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    } else {
      onChange(value.includes(v) ? [] : [v]);
      setOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-muted-foreground text-sm">{label}:</span>
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger asChild>
          <button
            className={cn(
              'bg-card flex h-8 items-center justify-between gap-2 rounded-md border px-2.5 text-sm',
              width
            )}
            data-testid={`${label.toLowerCase().replace(/\s+/g, '-')}-select-filter`}
            type="button">
            <span className={cn('truncate', !selectedLabels.length && 'text-muted-foreground')}>
              {selectedLabels.length
                ? multiple && selectedLabels.length > 1
                  ? `${selectedLabels.length} selected`
                  : selectedLabels[0]
                : label}
            </span>
            <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-0">
          <Command shouldFilter={!loader}>
            {searchable || loader ? (
              <CommandInput
                onValueChange={setSearch}
                placeholder={`Search ${label.toLowerCase()}…`}
                value={search}
              />
            ) : null}
            <CommandList>
              {loading ? (
                <div className="text-muted-foreground p-3 text-center text-xs">Loading…</div>
              ) : (
                <CommandEmpty>No results.</CommandEmpty>
              )}
              <CommandGroup>
                {opts.map((o) => (
                  <CommandItem key={o.value} onSelect={() => toggle(o.value)} value={o.label}>
                    <Check
                      className={cn(
                        'mr-2 size-4',
                        value.includes(o.value) ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className="flex flex-col">
                      <span className="text-sm">{o.label}</span>
                      {o.sub ? (
                        <span className="text-muted-foreground text-[11px]">{o.sub}</span>
                      ) : null}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export interface TcFilterValues {
  tableFqn?: string;
  testPlatforms?: string[];
  testCaseType?: string;
  testCaseStatus?: string;
  lastRunDays?: string;
  tier?: string;
  tags?: string[];
  serviceName?: string;
  dataQualityDimension?: string;
}

export function TestCaseFilters({
  visible,
  onVisibleChange,
  values,
  onChange,
}: {
  visible: TcFilterKey[];
  onVisibleChange: (next: TcFilterKey[]) => void;
  values: TcFilterValues;
  onChange: (patch: Partial<TcFilterValues>) => void;
}) {
  const toggleVisible = (key: TcFilterKey) => {
    onVisibleChange(
      visible.includes(key) ? visible.filter((k) => k !== key) : [...visible, key]
    );
  };

  const single = (v?: string) => (v ? [v] : []);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="border-primary text-primary inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-sm font-medium"
            data-testid="advanced-filter"
            type="button">
            Advanced <ChevronRight className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {TC_FILTERS.map((f) => (
            <DropdownMenuCheckboxItem
              checked={visible.includes(f.key)}
              key={f.key}
              onCheckedChange={() => toggleVisible(f.key)}
              onSelect={(e) => e.preventDefault()}>
              {f.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {visible.includes('table') && (
        <LabeledSelect
          label="Table"
          loader={tableLoader}
          onChange={(v) => onChange({ tableFqn: v[0] })}
          searchable
          value={single(values.tableFqn)}
          width="w-64"
        />
      )}
      {visible.includes('platform') && (
        <LabeledSelect
          label="Platform"
          multiple
          onChange={(v) => onChange({ testPlatforms: v })}
          options={PLATFORM_OPTIONS}
          value={values.testPlatforms ?? []}
        />
      )}
      {visible.includes('type') && (
        <LabeledSelect
          label="Type"
          onChange={(v) => onChange({ testCaseType: v[0] })}
          options={TYPE_OPTIONS}
          value={single(values.testCaseType)}
        />
      )}
      {visible.includes('status') && (
        <LabeledSelect
          label="Status"
          onChange={(v) => onChange({ testCaseStatus: v[0] })}
          options={STATUS_OPTIONS}
          value={single(values.testCaseStatus)}
        />
      )}
      {visible.includes('lastRun') && (
        <LabeledSelect
          label="Last Run"
          onChange={(v) => onChange({ lastRunDays: v[0] })}
          options={LAST_RUN_OPTIONS}
          value={single(values.lastRunDays)}
        />
      )}
      {visible.includes('tier') && (
        <LabeledSelect
          label="Tier"
          loader={tierLoader}
          onChange={(v) => onChange({ tier: v[0] })}
          value={single(values.tier)}
        />
      )}
      {visible.includes('tags') && (
        <LabeledSelect
          label="Tags"
          loader={tagLoader}
          multiple
          onChange={(v) => onChange({ tags: v })}
          searchable
          value={values.tags ?? []}
          width="w-64"
        />
      )}
      {visible.includes('service') && (
        <LabeledSelect
          label="Service"
          loader={serviceLoader}
          onChange={(v) => onChange({ serviceName: v[0] })}
          searchable
          value={single(values.serviceName)}
          width="w-64"
        />
      )}
      {visible.includes('dimension') && (
        <LabeledSelect
          label="Dimension"
          onChange={(v) => onChange({ dataQualityDimension: v[0] })}
          options={DIMENSION_OPTIONS}
          value={single(values.dataQualityDimension)}
          width="w-56"
        />
      )}
    </div>
  );
}
