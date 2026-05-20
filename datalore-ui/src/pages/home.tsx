import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  Database,
  Network,
  TestTube2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ComponentType } from 'react';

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
import { cn } from '@/lib/utils';

const recentTables = [
  { name: 'fct_orders', owner: 'data-eng', tag: 'PII', updated: '2h ago' },
  { name: 'dim_customer', owner: 'data-eng', tag: 'Tier-1', updated: '6h ago' },
  { name: 'stg_events', owner: 'platform', tag: 'Raw', updated: 'yesterday' },
  {
    name: 'mart_revenue_daily',
    owner: 'analytics',
    tag: 'Verified',
    updated: 'yesterday',
  },
  {
    name: 'audit_login_attempts',
    owner: 'security',
    tag: 'Restricted',
    updated: '2 days ago',
  },
  {
    name: 'fct_payments',
    owner: 'data-eng',
    tag: 'PII',
    updated: '3 days ago',
  },
];

const activity = [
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

function StatCard({
  delta,
  hint,
  icon: Icon,
  label,
  trend,
  value,
}: {
  delta: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  trend: 'up' | 'down';
  value: string;
}) {
  const TrendIcon = trend === 'up' ? TrendingUp : TrendingDown;

  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tracking-tight">
          {value}
        </CardTitle>
        <CardAction>
          <Icon className="text-muted-foreground size-4" />
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          <TrendIcon
            className={cn(
              'size-3',
              trend === 'up' ? 'text-emerald-600' : 'text-rose-600'
            )}
          />
          <span
            className={trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}>
            {delta}
          </span>
          <span>{hint}</span>
        </p>
      </CardContent>
    </Card>
  );
}

export function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, Salih
        </h1>
        <p className="text-muted-foreground text-sm">
          Here&apos;s what&apos;s happening across your data platform.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          delta="+8.2%"
          hint="vs. last week"
          icon={Database}
          label="Tables"
          trend="up"
          value="4,218"
        />
        <StatCard
          delta="+12.4%"
          hint="last 24h"
          icon={Activity}
          label="Pipelines run"
          trend="up"
          value="312"
        />
        <StatCard
          delta="−3"
          hint="vs. yesterday"
          icon={TestTube2}
          label="Quality alerts"
          trend="down"
          value="7"
        />
        <StatCard
          delta="+2.1%"
          hint="this month"
          icon={Network}
          label="Lineage edges"
          trend="up"
          value="12.4k"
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
                <ul className="divide-y">
                  {recentTables.map((t) => (
                    <li
                      className="group hover:bg-accent/40 flex cursor-pointer items-center justify-between gap-4 px-4 py-2.5"
                      key={t.name}>
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-md">
                          <Database className="text-muted-foreground size-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">
                            {t.name}
                          </div>
                          <div className="text-muted-foreground truncate text-xs">
                            {t.owner} · {t.updated}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="font-normal" variant="outline">
                          {t.tag}
                        </Badge>
                        <ChevronRight className="text-muted-foreground size-4 opacity-0 group-hover:opacity-100" />
                      </div>
                    </li>
                  ))}
                </ul>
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
            <CardTitle className="text-base">Activity</CardTitle>
            <CardDescription>Last 24 hours.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm">
              {activity.map((a, i) => (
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
