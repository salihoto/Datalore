import { ArrowDown, ArrowUp, ChevronsUpDown, MoreVertical } from 'lucide-react';
import { Link } from 'react-router-dom';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { IncidentResolutionStatus, TestCase } from './api';
import { StatusBadge } from './status';

export type SortField = 'testCaseResult.timestamp' | 'name.keyword';
export interface SortState {
  field: SortField;
  order: 'asc' | 'desc';
}

function parseEntityLink(entityLink: string): { tableFqn: string; column: string | null } {
  const inner = entityLink.replace(/^<#E::table::/, '').replace(/>$/, '');
  const [tablePart, , columnPart] = inner.split('::');
  const isColumn = entityLink.includes('::columns::');
  const tableFqn = isColumn ? inner.split('::columns::')[0] : tablePart;

  return {
    tableFqn,
    column: isColumn ? (columnPart ?? inner.split('::columns::')[1] ?? null) : null,
  };
}

function DateTimeCell({ ts }: { ts?: number }) {
  if (!ts) return <span className="text-muted-foreground">--</span>;
  const d = new Date(ts);

  return (
    <div className="flex flex-col leading-tight">
      <span className="text-sm">
        {d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
      </span>
      <span className="text-muted-foreground text-xs">
        {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
      </span>
    </div>
  );
}

const INCIDENT_CLS: Record<string, string> = {
  New: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Ack: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Assigned: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

function IncidentCell({ incident }: { incident?: IncidentResolutionStatus }) {
  if (!incident?.testCaseResolutionStatusType) {
    return <span className="text-muted-foreground">--</span>;
  }
  const type = incident.testCaseResolutionStatusType;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        INCIDENT_CLS[type] ?? 'bg-slate-100 text-slate-600 ring-slate-500/20'
      )}>
      {type}
    </span>
  );
}

function SortHeader({
  label,
  active,
  order,
  onClick,
}: {
  label: string;
  active: boolean;
  order: 'asc' | 'desc';
  onClick: () => void;
}) {
  const Icon = !active ? ChevronsUpDown : order === 'asc' ? ArrowUp : ArrowDown;

  return (
    <button
      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium"
      onClick={onClick}
      type="button">
      {label}
      <Icon className="size-3.5" />
    </button>
  );
}

export function TestCaseTable({
  testCases,
  loading,
  sort,
  onSortChange,
  enableBulk,
  selectedKeys,
  onToggleKey,
  onToggleAll,
  incidentMap,
  onEdit,
  onDelete,
}: {
  testCases: TestCase[];
  loading: boolean;
  sort: SortState;
  onSortChange: (field: SortField) => void;
  enableBulk: boolean;
  selectedKeys: Set<string>;
  onToggleKey: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  incidentMap: Record<string, IncidentResolutionStatus>;
  onEdit: (tc: TestCase) => void;
  onDelete: (tc: TestCase) => void;
}) {
  const allSelected = testCases.length > 0 && testCases.every((tc) => selectedKeys.has(tc.id));

  return (
    <div className="overflow-x-auto rounded-xl border" data-testid="test-case-table">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground border-b text-left text-xs">
          <tr>
            {enableBulk ? (
              <th className="w-9 px-3 py-2.5">
                <input
                  aria-label="Select all"
                  checked={allSelected}
                  className="size-4 rounded border"
                  onChange={(e) => onToggleAll(e.target.checked)}
                  type="checkbox"
                />
              </th>
            ) : null}
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5 font-medium">Failed/Aborted Reason</th>
            <th className="px-3 py-2.5 font-medium">
              <SortHeader
                active={sort.field === 'testCaseResult.timestamp'}
                label="Last Run"
                onClick={() => onSortChange('testCaseResult.timestamp')}
                order={sort.order}
              />
            </th>
            <th className="px-3 py-2.5 font-medium">
              <SortHeader
                active={sort.field === 'name.keyword'}
                label="Name"
                onClick={() => onSortChange('name.keyword')}
                order={sort.order}
              />
            </th>
            <th className="px-3 py-2.5 font-medium">Table</th>
            <th className="px-3 py-2.5 font-medium">Column</th>
            <th className="px-3 py-2.5 font-medium">Incident</th>
            <th className="w-20 px-3 py-2.5 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <tr key={i}>
                <td className="px-3 py-3" colSpan={enableBulk ? 9 : 8}>
                  <div className="bg-muted/50 h-6 animate-pulse rounded" />
                </td>
              </tr>
            ))
          ) : testCases.length === 0 ? (
            <tr>
              <td
                className="text-muted-foreground px-3 py-12 text-center"
                colSpan={enableBulk ? 9 : 8}>
                No test cases found.
              </td>
            </tr>
          ) : (
            testCases.map((tc) => {
              const link = parseEntityLink(tc.entityLink ?? '');
              const result = tc.testCaseResult;
              const showReason =
                result?.result && result.testCaseStatus !== 'Success' ? result.result : null;

              return (
                <tr className="hover:bg-muted/30" key={tc.id}>
                  {enableBulk ? (
                    <td className="px-3 py-3">
                      <input
                        aria-label={`Select ${tc.name}`}
                        checked={selectedKeys.has(tc.id)}
                        className="size-4 rounded border"
                        onChange={() => onToggleKey(tc.id)}
                        type="checkbox"
                      />
                    </td>
                  ) : null}
                  <td className="px-3 py-3">
                    <StatusBadge status={result?.testCaseStatus} />
                  </td>
                  <td className="max-w-60 px-3 py-3">
                    {showReason ? (
                      <span
                        className="text-muted-foreground line-clamp-2 break-all"
                        title={showReason}>
                        {showReason}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <DateTimeCell ts={result?.timestamp} />
                  </td>
                  <td className="max-w-50 px-3 py-3">
                    <Link
                      className="text-primary font-medium break-words hover:underline"
                      to={`/test-case/${encodeURIComponent(tc.fullyQualifiedName)}`}>
                      {tc.displayName || tc.name}
                    </Link>
                  </td>
                  <td className="max-w-50 px-3 py-3">
                    {link.tableFqn ? (
                      <Link
                        className="text-primary break-words hover:underline"
                        to={`/table/${encodeURIComponent(link.tableFqn)}`}>
                        {link.tableFqn}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {link.column ? (
                      <span>{link.column}</span>
                    ) : (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <IncidentCell incident={tc.incidentId ? incidentMap[tc.fullyQualifiedName] : undefined} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="hover:bg-muted inline-flex size-7 items-center justify-center rounded-md"
                          data-testid={`action-dropdown-${tc.name}`}
                          type="button">
                          <MoreVertical className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(tc)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onDelete(tc)}>
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
