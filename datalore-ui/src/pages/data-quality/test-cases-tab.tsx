import { ChevronDown, MoreVertical, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

import {
  fetchTestCaseSummaryPanel,
  getIncidentByStateId,
  IncidentResolutionStatus,
  listTestCasesBySearch,
  ListTestCaseParams,
  TestCase,
  TestSummary,
} from './api';
import {
  AddToBundleDialog,
  CreateBundleDialog,
  CreateTestCaseDialog,
  DeleteTestCaseDialog,
  EditTestCaseDialog,
} from './test-case-modals';
import {
  DEFAULT_FILTERS,
  TcFilterKey,
  TcFilterValues,
  TestCaseFilters,
} from './test-case-filters';
import { SortField, SortState, TestCaseTable } from './test-case-table';
import { PieChartSummaryPanel } from './summary-panel';

const PAGE_SIZES = [10, 25, 50];

function entityLinkFromTable(fqn: string): string {
  return `<#E::table::${fqn}>`;
}

function buildParams(
  values: TcFilterValues,
  search: string,
  sort: SortState,
  page: number,
  pageSize: number
): ListTestCaseParams {
  const p: ListTestCaseParams = {
    limit: pageSize,
    offset: (page - 1) * pageSize,
    includeAllTests: true,
    fields: ['testCaseResult', 'testSuite', 'incidentId'],
    sortField: sort.field,
    sortType: sort.order,
    q: search ? `*${search}*` : undefined,
  };
  if (values.tableFqn) p.entityLink = entityLinkFromTable(values.tableFqn);
  if (values.testPlatforms?.length) p.testPlatforms = values.testPlatforms;
  if (values.testCaseType && values.testCaseType !== 'all')
    p.testCaseType = values.testCaseType as 'table' | 'column';
  if (values.testCaseStatus)
    p.testCaseStatus = values.testCaseStatus as ListTestCaseParams['testCaseStatus'];
  if (values.tier) p.tier = values.tier;
  if (values.tags?.length) p.tags = values.tags;
  if (values.serviceName) p.serviceName = values.serviceName;
  if (values.dataQualityDimension) p.dataQualityDimension = values.dataQualityDimension;
  if (values.lastRunDays) {
    p.endTimestamp = Date.now();
    p.startTimestamp = p.endTimestamp - Number(values.lastRunDays) * 86400000;
  }

  return p;
}

export function TestCasesTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const createTcOpen = searchParams.get('create') === 'test-case';
  const closeCreateTc = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    setSearchParams(next, { replace: true });
  };

  const initialValues = useMemo<TcFilterValues>(
    () => ({
      testCaseStatus: searchParams.get('testCaseStatus') ?? undefined,
      dataQualityDimension: searchParams.get('dataQualityDimension') ?? undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [visibleFilters, setVisibleFilters] = useState<TcFilterKey[]>(() => {
    const extra: TcFilterKey[] = [];
    if (initialValues.dataQualityDimension) extra.push('dimension');
    return Array.from(new Set([...DEFAULT_FILTERS, ...extra]));
  });
  const [filterValues, setFilterValues] = useState<TcFilterValues>(initialValues);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortState>({
    field: 'testCaseResult.timestamp',
    order: 'desc',
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  const [incidentMap, setIncidentMap] = useState<Record<string, IncidentResolutionStatus>>({});
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const [editTc, setEditTc] = useState<TestCase | null>(null);
  const [deleteTc, setDeleteTc] = useState<TestCase | null>(null);
  const [addBundleOpen, setAddBundleOpen] = useState(false);
  const [createBundleOpen, setCreateBundleOpen] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setSearch(searchInput.trim()), 400);

    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [filterValues, search, sort, pageSize]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = buildParams(filterValues, search, sort, page, pageSize);
      const { data, paging } = await listTestCasesBySearch(params);
      setTestCases(data);
      setTotal(paging.total);

      const withIncident = data.filter((tc) => tc.incidentId);
      const incidents = await Promise.allSettled(
        withIncident.map((tc) => getIncidentByStateId(tc.incidentId!))
      );
      const map: Record<string, IncidentResolutionStatus> = {};
      incidents.forEach((res, i) => {
        if (res.status === 'fulfilled' && res.value.length) {
          const fqn = withIncident[i].fullyQualifiedName;
          map[fqn] = res.value[0];
        }
      });
      setIncidentMap(map);
    } catch {
      setTestCases([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [filterValues, search, sort, page, pageSize]);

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

  const handleSort = (field: SortField) => {
    setSort((prev) =>
      prev.field === field
        ? { field, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { field, order: 'desc' }
    );
  };

  const toggleKey = (id: string) =>
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);

      return next;
    });

  const toggleAll = (checked: boolean) =>
    setSelectedKeys(checked ? new Set(testCases.map((tc) => tc.id)) : new Set());

  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const selectedIds = Array.from(selectedKeys);

  return (
    <div className="flex flex-col gap-4" data-testid="test-case-container">
      <TestCaseFilters
        onChange={(patch) => setFilterValues((prev) => ({ ...prev, ...patch }))}
        onVisibleChange={setVisibleFilters}
        values={filterValues}
        visible={visibleFilters}
      />

      {summary ? <PieChartSummaryPanel summary={summary} /> : null}

      <div className="flex flex-col gap-3 rounded-xl border p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Test Case Insights</h2>
            <p className="text-muted-foreground text-xs">
              Access a centralized view of your dataset&apos;s health based on configured test
              validations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="h-9 pl-9"
                data-testid="test-case-search"
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search test case"
                value={searchInput}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="hover:bg-muted inline-flex size-9 items-center justify-center rounded-md border"
                  data-testid="manage-button"
                  type="button">
                  <MoreVertical className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Export</DropdownMenuItem>
                <DropdownMenuItem>View All</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {selectedKeys.size > 0 ? (
          <div className="bg-muted/50 flex flex-wrap items-center gap-3 rounded-md px-4 py-2">
            <span className="text-sm">{selectedKeys.size} test case(s) selected</span>
            <button
              className="text-primary text-sm"
              data-testid="bulk-clear-test-case-selection"
              onClick={() => setSelectedKeys(new Set())}
              type="button">
              Clear selection
            </button>
            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="bg-primary text-primary-foreground inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium"
                    data-testid="add-selected-to-bundle-suite"
                    type="button">
                    Add to Bundle Suite <ChevronDown className="size-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    data-testid="add-to-existing-bundle-suite"
                    onClick={() => setAddBundleOpen(true)}>
                    Add to existing bundle suite
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    data-testid="create-new-bundle-suite"
                    onClick={() => setCreateBundleOpen(true)}>
                    Create new bundle suite
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ) : null}

        <TestCaseTable
          enableBulk
          incidentMap={incidentMap}
          loading={loading}
          onDelete={setDeleteTc}
          onEdit={setEditTc}
          onSortChange={handleSort}
          onToggleAll={toggleAll}
          onToggleKey={toggleKey}
          selectedKeys={selectedKeys}
          sort={sort}
          testCases={testCases}
        />

        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs">
            {total.toLocaleString()} test case{total === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="hover:bg-muted inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-sm"
                  data-testid="page-size-selection-dropdown"
                  type="button">
                  {pageSize} / page <ChevronDown className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {PAGE_SIZES.map((s) => (
                  <DropdownMenuItem key={s} onClick={() => setPageSize(s)}>
                    {s} / page
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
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
        </div>
      </div>

      <EditTestCaseDialog
        onClose={() => setEditTc(null)}
        onSaved={(tc) =>
          setTestCases((prev) => prev.map((t) => (t.id === tc.id ? { ...t, ...tc } : t)))
        }
        testCase={editTc}
      />
      <DeleteTestCaseDialog
        onClose={() => setDeleteTc(null)}
        onDeleted={fetchData}
        testCase={deleteTc}
      />
      <AddToBundleDialog
        onAdded={() => setSelectedKeys(new Set())}
        onClose={() => setAddBundleOpen(false)}
        open={addBundleOpen}
        testCaseIds={selectedIds}
      />
      <CreateBundleDialog
        onClose={() => setCreateBundleOpen(false)}
        onCreated={() => setSelectedKeys(new Set())}
        open={createBundleOpen}
        testCaseIds={selectedIds}
      />
      <CreateTestCaseDialog
        onClose={closeCreateTc}
        onCreated={() => fetchData()}
        open={createTcOpen}
      />
    </div>
  );
}
