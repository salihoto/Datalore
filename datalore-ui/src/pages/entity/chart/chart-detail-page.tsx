import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  ChartEntity,
  fetchChart,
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

export function ChartDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [chart, setChart] = useState<ChartEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('charts', chart, setChart);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const c = await fetchChart(fqn!);
        if (!cancelled) setChart(c);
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
    if (!chart || !user) return false;
    const me = user.email ?? user.name;

    return (
      chart.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [chart, user]);

  const handleFollow = async () => {
    if (!chart || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('charts', chart.id, userId, !isFollowing);
      const refreshed = await fetchChart(chart.fullyQualifiedName);
      setChart(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!chart) return;
    try {
      await vote('charts', chart.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchChart(chart.fullyQualifiedName);
      setChart(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!chart) return;
    try {
      void navigator.clipboard.writeText(chart.fullyQualifiedName);
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-muted h-4 w-64 animate-pulse rounded" />
        <div className="bg-muted h-12 w-96 animate-pulse rounded" />
        <div className="bg-muted h-64 w-full animate-pulse rounded" />
      </div>
    );
  }

  if (error || !chart) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Chart not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const tabs: EntityTab[] = [
    {
      key: 'details',
      label: 'Details',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={chart.description}
            onSave={actions.saveDescription}
          />
          {chart.sourceUrl ? (
            <Button
              asChild
              className="h-8 gap-1.5 self-start text-xs"
              size="sm"
              variant="outline">
              <a href={chart.sourceUrl} rel="noreferrer" target="_blank">
                <ExternalLink className="size-3.5" />
                Open chart
              </a>
            </Button>
          ) : null}
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: chart.fullyQualifiedName,
      entityType: 'chart',
    }),
  ];

  const breadcrumb = [
    { label: 'Dashboard Services', href: '/settings/services/dashboards' },
    {
      label: chart.service?.name ?? '',
      href: `/service/dashboardServices/${chart.service?.name}`,
    },
  ];

  return (
    <EntityProvider actions={actions} data={chart} entityType="charts">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={chart}
        header={
          <DataAssetHeader
            extraPills={
              chart.chartType ? (
                <MetadataPill
                  editable={false}
                  label="Chart Type"
                  value={chart.chartType}
                />
              ) : null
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
