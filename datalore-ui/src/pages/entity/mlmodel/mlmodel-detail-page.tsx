import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchMlModel,
  MLModel,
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

export function MLModelDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [model, setModel] = useState<MLModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('mlmodels', model, setModel);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const m = await fetchMlModel(fqn!);
        if (!cancelled) setModel(m);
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
    if (!model || !user) return false;
    const me = user.email ?? user.name;

    return (
      model.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [model, user]);

  const handleFollow = async () => {
    if (!model || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('mlmodels', model.id, userId, !isFollowing);
      const refreshed = await fetchMlModel(model.fullyQualifiedName);
      setModel(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!model) return;
    try {
      await vote('mlmodels', model.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchMlModel(model.fullyQualifiedName);
      setModel(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!model) return;
    try {
      void navigator.clipboard.writeText(model.fullyQualifiedName);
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

  if (error || !model) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">ML Model not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const crossCutting = buildCrossCuttingTabs({
    entityFqn: model.fullyQualifiedName,
    entityType: 'mlmodel',
  });

  const tabs: EntityTab[] = [
    {
      key: 'features',
      label: 'Features',
      count: model.mlFeatures?.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={model.description}
            onSave={actions.saveDescription}
          />
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">Features Used</h2>
            {model.mlFeatures?.length ? (
              <ul className="flex flex-col gap-3">
                {model.mlFeatures.map((f) => (
                  <li
                    className="bg-card rounded-xl border px-5 py-4"
                    key={f.name}>
                    <div className="text-foreground text-sm font-semibold">
                      {f.name}
                    </div>
                    <dl className="text-muted-foreground mt-2 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-xs">
                      <dt>Type:</dt>
                      <dd className="text-foreground font-medium">
                        {f.dataType ?? '—'}
                      </dd>
                      <dt>Algorithm:</dt>
                      <dd className="text-foreground font-medium">
                        {f.featureAlgorithm ?? '—'}
                      </dd>
                      <dt>Description:</dt>
                      <dd className="text-foreground">
                        {f.description ?? '—'}
                      </dd>
                    </dl>
                    {f.tags?.length ? (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {f.tags.map((t) => (
                          <Badge
                            className="text-[10px]"
                            key={t.tagFQN}
                            variant="secondary">
                            {t.tagFQN.split('.').slice(-1)[0]}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                No features registered.
              </p>
            )}
          </section>
        </div>
      ),
    },
    crossCutting[0], // Activity Feed
    { key: 'details', label: 'Details', placeholder: true },
    ...crossCutting.slice(1), // Lineage, Contract, Custom Properties
  ];

  const breadcrumb = [
    { label: 'ML Model Services', href: '/settings/services/mlmodels' },
    {
      label: model.service?.name ?? '',
      href: `/service/mlmodelServices/${model.service?.name}`,
    },
  ];

  return (
    <EntityProvider actions={actions} data={model} entityType="mlmodels">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={model}
        header={
          <DataAssetHeader
            extraPills={
              <>
                <MetadataPill
                  editable={false}
                  label="Algorithm"
                  value={model.algorithm ?? 'mlmodel'}
                />
                <MetadataPill
                  editable={false}
                  label="Dashboard"
                  value={
                    model.dashboard ? (
                      <Link
                        className="text-primary hover:underline"
                        to={`/dashboard/${model.dashboard.fullyQualifiedName}`}>
                        {model.dashboard.displayName ?? model.dashboard.name}
                      </Link>
                    ) : null
                  }
                />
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
