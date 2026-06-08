import { ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  getTestCaseByName,
  getTestCaseResults,
  IncidentResolutionStatus,
  getIncidentByStateId,
  TestCase,
  TestCaseResultRow,
} from './api';
import { StatusBadge } from './status';

function tableFqnFromLink(entityLink?: string): string {
  if (!entityLink) return '';
  const inner = entityLink.replace(/^<#E::table::/, '').replace(/>$/, '');

  return inner.split('::columns::')[0];
}

function fmtDateTime(ts?: number): string {
  if (!ts) return '--';
  const d = new Date(ts);

  return `${d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })} ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function TestCaseDetailPage() {
  const { fqn, tab = 'test-case-results' } = useParams<{ fqn: string; tab?: string }>();
  const [testCase, setTestCase] = useState<TestCase | null>(null);
  const [results, setResults] = useState<TestCaseResultRow[]>([]);
  const [incident, setIncident] = useState<IncidentResolutionStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const tc = await getTestCaseByName(fqn!);
        if (cancelled) return;
        setTestCase(tc);
        const endTs = Date.now();
        const startTs = endTs - 120 * 86400000;
        const [res, inc] = await Promise.all([
          getTestCaseResults(fqn!, startTs, endTs),
          tc.incidentId ? getIncidentByStateId(tc.incidentId) : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setResults(res);
        setIncident(inc[0] ?? null);
      } catch {
        if (!cancelled) setTestCase(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [fqn]);

  const tableFqn = useMemo(() => tableFqnFromLink(testCase?.entityLink), [testCase]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-muted/40 h-16 animate-pulse rounded-xl" />
        <div className="bg-muted/40 h-64 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (!testCase) {
    return (
      <div className="text-muted-foreground py-12 text-center text-sm">
        Test case not found.
      </div>
    );
  }

  const latest = testCase.testCaseResult ?? results[0];

  return (
    <div className="flex flex-col gap-5" data-testid="test-case-details">
      <nav className="text-muted-foreground flex items-center gap-1 text-xs">
        <Link className="hover:text-foreground" to="/incident-manager">
          Incident Manager
        </Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">{testCase.displayName || testCase.name}</span>
      </nav>

      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {testCase.displayName || testCase.name}
          </h1>
          <StatusBadge status={latest?.testCaseStatus} />
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {tableFqn ? (
            <span>
              Table:{' '}
              <Link
                className="text-primary hover:underline"
                to={`/table/${encodeURIComponent(tableFqn)}`}>
                {tableFqn}
              </Link>
            </span>
          ) : null}
          {testCase.testDefinition?.name ? (
            <span>Test: {testCase.testDefinition.name}</span>
          ) : null}
        </div>
        {testCase.description ? (
          <p className="text-muted-foreground text-sm">{testCase.description}</p>
        ) : null}
      </header>

      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="test-case-results">Test Results</TabsTrigger>
          <TabsTrigger value="sql-query">Details</TabsTrigger>
          <TabsTrigger value="issues">Incidents</TabsTrigger>
        </TabsList>

        <TabsContent className="mt-4" value="test-case-results">
          <div className="overflow-x-auto rounded-xl border" data-testid="test-results-table">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-muted-foreground border-b text-left text-xs">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Last Run</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {results.length === 0 ? (
                  <tr>
                    <td className="text-muted-foreground px-3 py-10 text-center" colSpan={3}>
                      No results in the last 120 days.
                    </td>
                  </tr>
                ) : (
                  results.map((r, i) => (
                    <tr className="hover:bg-muted/30" key={i}>
                      <td className="px-3 py-3">{fmtDateTime(r.timestamp)}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={r.testCaseStatus} />
                      </td>
                      <td className="text-muted-foreground max-w-xl px-3 py-3 break-words">
                        {r.result || '--'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent className="mt-4" value="sql-query">
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border p-4">
              <h3 className="mb-2 text-sm font-semibold">Test Definition</h3>
              <p className="text-muted-foreground text-sm">
                {testCase.testDefinition?.displayName || testCase.testDefinition?.name || '--'}
              </p>
            </div>
            <div className="rounded-xl border p-4">
              <h3 className="mb-2 text-sm font-semibold">Parameters</h3>
              {testCase.parameterValues?.length ? (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {testCase.parameterValues.map((p) => (
                    <div className="flex flex-col" key={p.name}>
                      <dt className="text-muted-foreground text-xs">{p.name}</dt>
                      <dd className="break-all">{p.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-muted-foreground text-sm">No parameters.</p>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent className="mt-4" value="issues">
          <div className="rounded-xl border p-4">
            {incident ? (
              <div className="flex flex-col gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="font-medium">{incident.testCaseResolutionStatusType}</span>
                </div>
                {incident.severity ? (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Severity:</span>
                    <span className="font-medium">{incident.severity}</span>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No open incidents.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
