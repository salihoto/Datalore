import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  getTestSuiteByName,
  listTestCasesBySearch,
  TestCase,
  TestSuite,
} from './api';
import { TestCaseTable } from './test-case-table';

function StatPill({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-muted/40 flex flex-col gap-0.5 rounded-lg px-4 py-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground text-lg font-semibold tabular-nums">{value}</span>
    </div>
  );
}

export function TestSuiteDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const [suite, setSuite] = useState<TestSuite | null>(null);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const s = await getTestSuiteByName(fqn!);
        if (cancelled) return;
        setSuite(s);
        const { data } = await listTestCasesBySearch({
          testSuiteId: s.id,
          fields: ['testCaseResult', 'incidentId'],
          limit: 50,
        });
        if (!cancelled) setTestCases(data);
      } catch {
        if (!cancelled) setSuite(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [fqn]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-muted/40 h-16 animate-pulse rounded-xl" />
        <div className="bg-muted/40 h-64 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (!suite) {
    return (
      <div className="text-muted-foreground py-12 text-center text-sm">
        Test suite not found.
      </div>
    );
  }

  const s = suite.summary ?? {};

  return (
    <div className="flex flex-col gap-5" data-testid="test-suite-details">
      <nav className="text-muted-foreground flex items-center gap-1 text-xs">
        <Link className="hover:text-foreground" to="/data-quality/test-suites/bundle-suites">
          Test Suites
        </Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">{suite.displayName || suite.name}</span>
      </nav>

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {suite.displayName || suite.name}
        </h1>
        {suite.description ? (
          <p className="text-muted-foreground text-sm">{suite.description}</p>
        ) : null}
        <div className="text-muted-foreground text-sm">
          Owners:{' '}
          {suite.owners && suite.owners.length > 0
            ? suite.owners.map((o) => o.displayName || o.name).join(', ')
            : 'No Owners'}
        </div>
      </header>

      <div className="flex flex-wrap gap-3">
        <StatPill label="Total Tests" value={s.total ?? 0} />
        <StatPill label="Success" value={s.success ?? 0} />
        <StatPill label="Failed" value={s.failed ?? 0} />
        <StatPill label="Aborted" value={s.aborted ?? 0} />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Test Cases</h2>
        <TestCaseTable
          enableBulk={false}
          incidentMap={{}}
          loading={false}
          onDelete={() => undefined}
          onEdit={() => undefined}
          onSortChange={() => undefined}
          onToggleAll={() => undefined}
          onToggleKey={() => undefined}
          selectedKeys={new Set()}
          sort={{ field: 'testCaseResult.timestamp', order: 'desc' }}
          testCases={testCases}
        />
      </div>
    </div>
  );
}
