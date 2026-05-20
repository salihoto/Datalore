import { Database, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const results = [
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

export function ExplorePage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Explore</h1>
        <p className="text-muted-foreground text-sm">
          Search across tables, dashboards, topics, ML models and more.
        </p>
      </header>

      <Card>
        <CardContent>
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="h-10 pl-9 text-sm"
              placeholder='Try "fct_orders" or "owner:data-eng"'
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {['Tables', 'Dashboards', 'Pipelines', 'Topics', 'ML Models'].map(
              (filter) => (
                <Badge
                  className="hover:bg-accent cursor-pointer font-normal"
                  key={filter}
                  variant="outline">
                  {filter}
                </Badge>
              )
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {results.map((t) => (
          <Card
            className="hover:border-ring cursor-pointer transition-all hover:shadow"
            key={t.name}>
            <CardContent className="flex items-start gap-3">
              <div className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-md">
                <Database className="text-muted-foreground size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-medium">{t.name}</div>
                  <Badge className="font-normal" variant="outline">
                    {t.tag}
                  </Badge>
                </div>
                <div className="text-muted-foreground mt-0.5 truncate text-xs">
                  {t.owner} · updated {t.updated}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
