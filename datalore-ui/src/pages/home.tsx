import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Database,
  Layers,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ComponentType, useEffect, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';

interface PagedResponse<T> {
  data: T[];
  paging?: { total?: number };
}

interface EntityReference {
  displayName?: string;
  name: string;
}

interface OwnerReference extends EntityReference {
  type?: string;
}

interface TagLabel {
  tagFQN: string;
}

interface TableSummary {
  database?: EntityReference;
  databaseSchema?: EntityReference;
  displayName?: string;
  fullyQualifiedName?: string;
  id: string;
  name: string;
  owners?: OwnerReference[];
  tags?: TagLabel[];
  updatedAt?: number;
}

const TIME_BUCKETS: Array<{ ms: number; suffix: string }> = [
  { ms: 60_000, suffix: 'just now' },
  { ms: 60 * 60_000, suffix: 'm ago' },
  { ms: 24 * 60 * 60_000, suffix: 'h ago' },
  { ms: 30 * 24 * 60 * 60_000, suffix: 'd ago' },
];

function formatUpdated(ts?: number): string {
  if (!ts) return '';
  const delta = Date.now() - ts;
  if (delta < TIME_BUCKETS[0].ms) return TIME_BUCKETS[0].suffix;
  if (delta < TIME_BUCKETS[1].ms)
    return `${Math.floor(delta / 60_000)}${TIME_BUCKETS[1].suffix}`;
  if (delta < TIME_BUCKETS[2].ms)
    return `${Math.floor(delta / 3_600_000)}${TIME_BUCKETS[2].suffix}`;
  if (delta < TIME_BUCKETS[3].ms)
    return `${Math.floor(delta / 86_400_000)}${TIME_BUCKETS[3].suffix}`;

  return new Date(ts).toLocaleDateString();
}

function ownerLabel(owners?: OwnerReference[]): string {
  if (!owners?.length) return '—';

  return owners
    .map((o) => o.displayName ?? o.name)
    .filter(Boolean)
    .join(', ');
}

function StatCard({
  delta,
  hint,
  icon: Icon,
  label,
  loading,
  value,
}: {
  delta?: string;
  hint?: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  loading: boolean;
  value: number | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tracking-tight">
          {loading ? (
            <span className="text-muted-foreground">…</span>
          ) : (
            (value ?? 0).toLocaleString()
          )}
        </CardTitle>
        <CardAction>
          <Icon className="text-muted-foreground size-4" />
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          {delta ? (
            <>
              <TrendingUp className="text-primary size-3" />
              <span className="text-primary">{delta}</span>
            </>
          ) : null}
          <span>{hint ?? ' '}</span>
        </p>
      </CardContent>
    </Card>
  );
}

interface Counts {
  databases: number | null;
  glossaryTerms: number | null;
  tables: number | null;
  users: number | null;
}

const MOCK_ACTIVITY = [
  {
    action: 'ran a quality test on',
    target: 'fct_orders',
    time: '3m',
    who: 'data-eng-bot',
  },
  {
    action: 'updated description for',
    target: 'dim_customer',
    time: '21m',
    who: 'okan',
  },
  {
    action: 'added a tag to',
    target: 'mart_revenue_daily',
    time: '1h',
    who: 'salih',
  },
  {
    action: 'opened an incident on',
    target: 'stg_events',
    time: '4h',
    who: 'platform',
  },
];

async function countOf(path: string): Promise<number | null> {
  try {
    const r = await api<PagedResponse<unknown>>(`${path}?limit=1`);

    return r.paging?.total ?? r.data.length;
  } catch {
    return null;
  }
}

async function fetchRecentTables(): Promise<TableSummary[]> {
  try {
    const r = await api<PagedResponse<TableSummary>>(
      '/api/v1/tables?limit=6&fields=owners,tags,database,databaseSchema'
    );

    return r.data ?? [];
  } catch {
    return [];
  }
}

export function HomePage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<Counts>({
    databases: null,
    glossaryTerms: null,
    tables: null,
    users: null,
  });
  const [countsLoading, setCountsLoading] = useState(true);
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [tablesLoading, setTablesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setCountsLoading(true);
      const [tables, databases, users, glossaryTerms] = await Promise.all([
        countOf('/api/v1/tables'),
        countOf('/api/v1/databases'),
        countOf('/api/v1/users'),
        countOf('/api/v1/glossaryTerms'),
      ]);
      if (cancelled) return;
      setCounts({ databases, glossaryTerms, tables, users });
      setCountsLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setTablesLoading(true);
      const rows = await fetchRecentTables();
      if (cancelled) return;
      setTables(rows);
      setTablesLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const greeting = user?.name
    ? `Welcome back, ${user.name === 'admin' ? 'admin' : user.name}`
    : 'Welcome back';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{greeting}</h1>
        <p className="text-muted-foreground text-sm">
          Here&apos;s what&apos;s happening across your data platform.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          hint="across your sources"
          icon={Database}
          label="Tables"
          loading={countsLoading}
          value={counts.tables}
        />
        <StatCard
          hint="connected"
          icon={Layers}
          label="Databases"
          loading={countsLoading}
          value={counts.databases}
        />
        <StatCard
          hint="active users"
          icon={Users}
          label="Users"
          loading={countsLoading}
          value={counts.users}
        />
        <StatCard
          hint="across all glossaries"
          icon={BookOpen}
          label="Glossary terms"
          loading={countsLoading}
          value={counts.glossaryTerms}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent tables</CardTitle>
            <CardDescription>
              Datasets the team has touched in the last few days.
            </CardDescription>
            <CardAction>
              <Button
                className="text-muted-foreground gap-1"
                size="sm"
                variant="ghost">
                View all
                <ArrowUpRight className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="recent">
              <TabsList>
                <TabsTrigger value="recent">Recent</TabsTrigger>
                <TabsTrigger value="owned">Owned</TabsTrigger>
                <TabsTrigger value="starred">Starred</TabsTrigger>
              </TabsList>

              <TabsContent
                className="overflow-hidden rounded-md border"
                value="recent">
                {tablesLoading ? (
                  <ul className="divide-y">
                    {[0, 1, 2, 3].map((i) => (
                      <li
                        className="flex items-center gap-3 px-4 py-2.5"
                        key={i}>
                        <div className="bg-muted size-7 shrink-0 animate-pulse rounded-md" />
                        <div className="flex-1 space-y-1.5">
                          <div className="bg-muted h-3 w-40 animate-pulse rounded" />
                          <div className="bg-muted h-2.5 w-24 animate-pulse rounded" />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : tables.length === 0 ? (
                  <div className="bg-muted/30 text-muted-foreground p-12 text-center text-sm">
                    No tables yet. Run an ingestion to populate the catalog.
                  </div>
                ) : (
                  <ul className="divide-y">
                    {tables.map((t) => (
                      <li
                        className="group hover:bg-accent flex cursor-pointer items-center justify-between gap-4 px-4 py-2.5"
                        key={t.id}>
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-md">
                            <Database className="text-muted-foreground size-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">
                              {t.displayName ?? t.name}
                            </div>
                            <div className="text-muted-foreground truncate text-xs">
                              {ownerLabel(t.owners)}
                              {t.updatedAt
                                ? ` · ${formatUpdated(t.updatedAt)}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {t.tags?.[0] ? (
                            <Badge className="font-normal" variant="outline">
                              {t.tags[0].tagFQN.split('.').pop()}
                            </Badge>
                          ) : null}
                          <ChevronRight className="text-muted-foreground size-4 opacity-0 group-hover:opacity-100" />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent
                className="bg-muted/30 text-muted-foreground rounded-md border p-12 text-center text-sm"
                value="owned">
                No datasets assigned to you yet.
              </TabsContent>

              <TabsContent
                className="bg-muted/30 text-muted-foreground rounded-md border p-12 text-center text-sm"
                value="starred">
                Star a dataset to keep it within reach.
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4" />
              Activity
            </CardTitle>
            <CardDescription>Sample feed (mock).</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm">
              {MOCK_ACTIVITY.map((a, i) => (
                <li className="flex items-start gap-3" key={i}>
                  <Avatar className="size-7">
                    <AvatarFallback className="text-[10px]">
                      {a.who.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm leading-snug">
                      <span className="font-medium">{a.who}</span>{' '}
                      <span className="text-muted-foreground">
                        {a.action}
                      </span>{' '}
                      <span className="font-medium">{a.target}</span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {a.time} ago
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
