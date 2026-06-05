import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  Dashboard,
  fetchDashboard,
  toggleFollow,
  vote,
} from '@/pages/entity/api';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

export function DashboardDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('dashboards', dashboard, setDashboard);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const d = await fetchDashboard(fqn!);
        if (!cancelled) setDashboard(d);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [fqn]);

  const isFollowing = useMemo(() => {
    if (!dashboard || !user) return false;
    const me = user.email ?? user.name;

    return (
      dashboard.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [dashboard, user]);

  const handleFollow = async () => {
    if (!dashboard || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('dashboards', dashboard.id, userId, !isFollowing);
      const refreshed = await fetchDashboard(dashboard.fullyQualifiedName);
      setDashboard(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!dashboard) return;
    try {
      await vote(
        'dashboards',
        dashboard.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDashboard(dashboard.fullyQualifiedName);
      setDashboard(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!dashboard) return;
    try {
      void navigator.clipboard.writeText(dashboard.fullyQualifiedName);
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-muted h-4 w-64 animate-pulse rounded" />
        <div className="bg-muted h-12 w-96 animate-pulse rounded" />
        <div className="bg-muted h-20 w-full animate-pulse rounded" />
        <div className="bg-muted h-64 w-full animate-pulse rounded" />
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Dashboard not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const charts = dashboard.charts ?? [];

  const tabs: EntityTab[] = [
    {
      key: 'details',
      label: 'Details',
      count: charts.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={dashboard.description}
            onSave={actions.saveDescription}
          />
          <div className="bg-card overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide">
                  <th className="border-b px-4 py-2.5">Chart Name</th>
                  <th className="border-b w-32 px-4 py-2.5">Chart Type</th>
                  <th className="border-b px-4 py-2.5">Description</th>
                  <th className="border-b w-32 px-4 py-2.5">Tags</th>
                </tr>
              </thead>
              <tbody>
                {charts.length ? (
                  charts.map((c) => (
                    <tr className="hover:bg-accent/30" key={c.id ?? c.name}>
                      <td className="border-b px-4 py-2.5">
                        <span className="text-primary text-sm font-medium">
                          {c.displayName ?? c.name}
                        </span>
                      </td>
                      <td className="border-b px-4 py-2.5 text-sm">
                        {c.chartType ?? '—'}
                      </td>
                      <td className="border-b px-4 py-2.5">
                        {c.description ? (
                          <p className="text-sm">{c.description}</p>
                        ) : (
                          <span className="text-muted-foreground/70 text-xs italic">
                            No description
                          </span>
                        )}
                      </td>
                      <td className="border-b px-4 py-2.5">
                        {c.tags?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {c.tags.slice(0, 2).map((t) => (
                              <Badge
                                className="text-[10px]"
                                key={t.tagFQN}
                                variant="secondary">
                                {t.tagFQN.split('.').slice(-1)[0]}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground/70 text-xs">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="text-muted-foreground px-4 py-8 text-center text-sm"
                      colSpan={4}>
                      No charts in this dashboard
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: dashboard.fullyQualifiedName,
      entityType: 'dashboard',
    }),
  ];

  const breadcrumb = [
    { label: 'Dashboard Services', href: '/settings/services/dashboards' },
    {
      label: dashboard.service?.name ?? '',
      href: `/service/dashboardServices/${dashboard.service?.name}`,
    },
  ];

  return (
    <EntityProvider
      actions={actions}
      data={dashboard}
      entityType="dashboards">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={dashboard}
        header={
          <DataAssetHeader
            extraPills={
              <>
                <MetadataPill
                  editable={false}
                  label="Dashboard Type"
                  value={dashboard.dashboardType ?? 'Dashboard'}
                />
                {dashboard.project ? (
                  <MetadataPill
                    editable={false}
                    label="Project"
                    value={dashboard.project}
                  />
                ) : null}
              </>
            }
            isFollowing={isFollowing}
            onCopyFqn={handleCopy}
            onDownvote={() => handleVote('down')}
            onFollow={handleFollow}
            onUpvote={() => handleVote('up')}
          />
        }
        sidebarExtras={<EntityCommonSidebar />}
        tabs={tabs}
      />
    </EntityProvider>
  );
}
