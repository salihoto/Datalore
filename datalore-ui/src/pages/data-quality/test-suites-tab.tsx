import { Check, ChevronDown, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { searchEntities } from '@/lib/api/search';
import { cn } from '@/lib/utils';

import {
  fetchTestCaseSummaryPanel,
  listTestSuitesBySearch,
  TestSuite,
  TestSummary,
} from './api';
import { PieChartSummaryPanel } from './summary-panel';

type SubTab = 'table-suites' | 'bundle-suites';

const PAGE_SIZE = 10;

interface OwnerOpt {
  key: string;
  label: string;
  sub?: string;
}

function OwnerFilter({
  value,
  onChange,
}: {
  value: OwnerOpt | null;
  onChange: (o: OwnerOpt | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [opts, setOpts] = useState<OwnerOpt[]>([]);
  const reqId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const id = ++reqId.current;
    const t = window.setTimeout(async () => {
      try {
        const r = await searchEntities({ index: ['user', 'team'], query: search.trim(), size: 25 });
        const list = r.hits.hits.map((h) => ({
          key: h._source.name ?? h._source.fullyQualifiedName ?? h._id,
          label: h._source.displayName || h._source.name || h._id,
          sub: h._source.entityType,
        }));
        if (reqId.current === id) setOpts(list);
      } catch {
        if (reqId.current === id) setOpts([]);
      }
    }, 300);

    return () => window.clearTimeout(t);
  }, [open, search]);

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-muted-foreground text-sm">Owner:</span>
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger asChild>
          <button
            className="bg-card flex h-8 w-44 items-center justify-between gap-2 rounded-md border px-2.5 text-sm"
            data-testid="owner-select-filter"
            type="button">
            <span className={cn('truncate', !value && 'text-muted-foreground')}>
              {value?.label ?? 'Owner'}
            </span>
            <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-0">
          <Command shouldFilter={false}>
            <CommandInput onValueChange={setSearch} placeholder="Search owner…" value={search} />
            <CommandList>
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup>
                {value ? (
                  <CommandItem
                    onSelect={() => {
                      onChange(null);
                      setOpen(false);
                    }}
                    value="__clear">
                    <span className="text-muted-foreground text-sm">Clear</span>
                  </CommandItem>
                ) : null}
                {opts.map((o) => (
                  <CommandItem
                    key={o.key}
                    onSelect={() => {
                      onChange(o);
                      setOpen(false);
                    }}
                    value={o.key}>
                    <Check
                      className={cn(
                        'mr-2 size-4',
                        value?.key === o.key ? 'opacity-100' : 'opacity-0'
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

function SuccessBar({ summary }: { summary?: { total?: number; success?: number } }) {
  const total = summary?.total ?? 0;
  const success = summary?.success ?? 0;
  const ratio = total ? success / total : 0;

  return (
    <div className="flex items-center gap-2">
      <div className="bg-muted h-2 w-32 overflow-hidden rounded-full">
        <div
          className="h-full rounded-full"
          style={{ width: `${ratio * 100}%`, backgroundColor: '#48ca9e' }}
        />
      </div>
      <span className="text-muted-foreground text-xs tabular-nums">
        {(ratio * 100).toFixed(2).replace(/\.00$/, '')}%
      </span>
    </div>
  );
}

function suiteDisplayName(suite: TestSuite, isTable: boolean): string {
  if (isTable) {
    return (
      suite.basicEntityReference?.fullyQualifiedName ??
      suite.fullyQualifiedName.replace(/\.testSuite$/, '')
    );
  }

  return suite.displayName || suite.name;
}

export function TestSuitesTab({ subTab }: { subTab?: string }) {
  const navigate = useNavigate();
  const activeSub: SubTab = subTab === 'bundle-suites' ? 'bundle-suites' : 'table-suites';
  const isTable = activeSub === 'table-suites';

  const [owner, setOwner] = useState<OwnerOpt | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<TestSummary | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setSearch(searchInput.trim()), 400);

    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [activeSub, owner, search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data, paging } = await listTestSuitesBySearch({
        testSuiteType: isTable ? 'basic' : 'logical',
        includeEmptyTestSuites: !isTable,
        owner: owner?.key,
        q: search || undefined,
        fields: ['owners', 'summary', 'basicEntityReference'],
        offset: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      });
      setSuites(data);
      setTotal(paging.total);
    } catch {
      setSuites([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [isTable, owner, search, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    let cancelled = false;
    fetchTestCaseSummaryPanel({})
      .then((s) => !cancelled && setSummary(s))
      .catch(() => !cancelled && setSummary(null));

    return () => {
      cancelled = true;
    };
  }, []);

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  return (
    <div className="flex flex-col gap-4" data-testid="test-suite-container">
      <OwnerFilter onChange={setOwner} value={owner} />

      {summary ? <PieChartSummaryPanel summary={summary} /> : null}

      <div className="flex flex-col gap-3 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-4">
          <div
            className="bg-muted/60 inline-flex rounded-lg p-1"
            data-testid="test-suite-sub-tab-container">
            {(
              [
                { key: 'table-suites', label: 'Table Suites' },
                { key: 'bundle-suites', label: 'Bundle Suites' },
              ] as const
            ).map((t) => (
              <button
                className={cn(
                  'rounded-md px-4 py-1.5 text-sm font-medium transition-colors',
                  activeSub === t.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                data-testid={`${t.key === 'table-suites' ? 'table' : 'bundle'}-suite-radio-btn`}
                key={t.key}
                onClick={() => navigate(`/data-quality/test-suites/${t.key}`)}
                type="button">
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-72">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="h-9 pl-9"
              data-testid="test-suite-search"
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search ${isTable ? 'Table Suites' : 'Bundle Suites'}`}
              value={searchInput}
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border" data-testid="test-suite-table">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground border-b text-left text-xs">
              <tr>
                <th className="px-3 py-2.5 font-medium">Name</th>
                <th className="px-3 py-2.5 font-medium">Tests</th>
                <th className="px-3 py-2.5 font-medium">Success %</th>
                <th className="px-3 py-2.5 font-medium">Owners</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-3 py-3" colSpan={4}>
                      <div className="bg-muted/50 h-6 animate-pulse rounded" />
                    </td>
                  </tr>
                ))
              ) : suites.length === 0 ? (
                <tr>
                  <td className="text-muted-foreground px-3 py-12 text-center" colSpan={4}>
                    {isTable
                      ? 'No table suites found.'
                      : 'No bundle suites yet. Create one from the Test Cases tab.'}
                  </td>
                </tr>
              ) : (
                suites.map((suite) => {
                  const name = suiteDisplayName(suite, isTable);
                  const tableFqn = isTable
                    ? suite.basicEntityReference?.fullyQualifiedName ??
                      suite.fullyQualifiedName.replace(/\.testSuite$/, '')
                    : '';

                  return (
                    <tr className="hover:bg-muted/30" key={suite.id}>
                      <td className="max-w-md px-3 py-3">
                        {isTable ? (
                          <Link
                            className="text-primary break-words hover:underline"
                            data-testid={suite.name}
                            to={`/table/${encodeURIComponent(tableFqn)}`}>
                            {name}
                          </Link>
                        ) : (
                          <Link
                            className="text-primary break-words hover:underline"
                            data-testid={suite.name}
                            to={`/test-suite/${encodeURIComponent(suite.fullyQualifiedName)}`}>
                            {name}
                          </Link>
                        )}
                      </td>
                      <td className="px-3 py-3 tabular-nums">{suite.summary?.total ?? 0}</td>
                      <td className="px-3 py-3">
                        <SuccessBar summary={suite.summary} />
                      </td>
                      <td className="text-muted-foreground px-3 py-3">
                        {suite.owners && suite.owners.length > 0
                          ? suite.owners.map((o) => o.displayName || o.name).join(', ')
                          : 'No Owners'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs">
            {total.toLocaleString()} {isTable ? 'table' : 'bundle'} suite{total === 1 ? '' : 's'}
          </span>
          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <button
                className="hover:bg-muted inline-flex h-8 items-center rounded-md border px-3 text-sm disabled:opacity-50"
                data-testid="previous"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                type="button">
                Previous
              </button>
              <span className="text-muted-foreground text-xs" data-testid="page-indicator">
                Page {page} of {totalPages}
              </span>
              <button
                className="hover:bg-muted inline-flex h-8 items-center rounded-md border px-3 text-sm disabled:opacity-50"
                data-testid="next"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                type="button">
                Next
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
