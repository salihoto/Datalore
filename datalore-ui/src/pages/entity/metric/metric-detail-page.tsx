import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { CodeViewer } from '@/components/ui/code-viewer';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchMetric,
  MetricEntity,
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

export function MetricDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [metric, setMetric] = useState<MetricEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('metrics', metric, setMetric);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const m = await fetchMetric(fqn!);
        if (!cancelled) setMetric(m);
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
    if (!metric || !user) return false;
    const me = user.email ?? user.name;

    return (
      metric.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [metric, user]);

  const handleFollow = async () => {
    if (!metric || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('metrics', metric.id, userId, !isFollowing);
      const refreshed = await fetchMetric(metric.fullyQualifiedName);
      setMetric(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!metric) return;
    try {
      await vote('metrics', metric.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchMetric(metric.fullyQualifiedName);
      setMetric(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!metric) return;
    try {
      void navigator.clipboard.writeText(metric.fullyQualifiedName);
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

  if (error || !metric) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Metric not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const expressionCode = metric.metricExpression?.code;

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <DescriptionCard
          description={metric.description}
          onSave={actions.saveDescription}
        />
      ),
    },
    {
      key: 'expression',
      label: 'Expression',
      render: () =>
        expressionCode ? (
          <CodeViewer
            code={expressionCode}
            language={metric.metricExpression?.language ?? 'SQL'}
          />
        ) : (
          <div className="bg-card text-muted-foreground rounded-xl border px-5 py-8 text-center text-sm">
            No expression defined for this metric.
          </div>
        ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: metric.fullyQualifiedName,
      entityType: 'metric',
    }).filter((t) => t.key !== 'contract'),
  ];

  const breadcrumb = [{ label: 'Metrics', href: '/metrics' }];

  return (
    <EntityProvider actions={actions} data={metric} entityType="metrics">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={metric}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {metric.metricType ? (
                  <MetadataPill
                    editable={false}
                    label="Metric Type"
                    value={metric.metricType}
                  />
                ) : null}
                {metric.unitOfMeasurement ? (
                  <MetadataPill
                    editable={false}
                    label="Unit"
                    value={metric.unitOfMeasurement}
                  />
                ) : null}
                {metric.granularity ? (
                  <MetadataPill
                    editable={false}
                    label="Granularity"
                    value={metric.granularity}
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
