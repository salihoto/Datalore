import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchPipeline,
  Pipeline,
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

export function PipelineDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('pipelines', pipeline, setPipeline);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const p = await fetchPipeline(fqn!);
        if (!cancelled) setPipeline(p);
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
    if (!pipeline || !user) return false;
    const me = user.email ?? user.name;

    return (
      pipeline.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [pipeline, user]);

  const handleFollow = async () => {
    if (!pipeline || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('pipelines', pipeline.id, userId, !isFollowing);
      const refreshed = await fetchPipeline(pipeline.fullyQualifiedName);
      setPipeline(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!pipeline) return;
    try {
      await vote(
        'pipelines',
        pipeline.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchPipeline(pipeline.fullyQualifiedName);
      setPipeline(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!pipeline) return;
    try {
      void navigator.clipboard.writeText(pipeline.fullyQualifiedName);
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

  if (error || !pipeline) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Pipeline not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const crossCutting = buildCrossCuttingTabs({
    entityFqn: pipeline.fullyQualifiedName,
    entityType: 'pipeline',
  });

  const tabs: EntityTab[] = [
    {
      key: 'tasks',
      label: 'Tasks',
      count: pipeline.tasks?.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={pipeline.description}
            onSave={actions.saveDescription}
          />
          <div className="bg-card overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide">
                  <th className="border-b px-4 py-2.5">Name</th>
                  <th className="border-b w-40 px-4 py-2.5">Type</th>
                  <th className="border-b px-4 py-2.5">Description</th>
                  <th className="border-b w-40 px-4 py-2.5">Owners</th>
                </tr>
              </thead>
              <tbody>
                {pipeline.tasks?.length ? (
                  pipeline.tasks.map((t) => (
                    <tr className="hover:bg-accent/30" key={t.name}>
                      <td className="border-b px-4 py-2.5">
                        <span className="text-primary inline-flex items-center gap-1 text-sm font-medium">
                          {t.displayName ?? t.name}
                          {t.sourceUrl ? (
                            <a
                              className="text-muted-foreground"
                              href={t.sourceUrl}
                              rel="noreferrer"
                              target="_blank">
                              <ExternalLink className="size-3" />
                            </a>
                          ) : null}
                        </span>
                      </td>
                      <td className="border-b px-4 py-2.5 text-sm">
                        {t.taskType ?? '—'}
                      </td>
                      <td className="border-b px-4 py-2.5">
                        {t.description ? (
                          <p className="text-sm">{t.description}</p>
                        ) : (
                          <span className="text-muted-foreground/70 text-xs italic">
                            No description
                          </span>
                        )}
                      </td>
                      <td className="text-muted-foreground border-b px-4 py-2.5 text-xs">
                        {t.owners?.length
                          ? t.owners
                              .map((o) => o.displayName ?? o.name)
                              .join(', ')
                          : 'No owners'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="text-muted-foreground px-4 py-8 text-center text-sm"
                      colSpan={4}>
                      No tasks in this pipeline
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    crossCutting[0], // Activity Feed
    { key: 'executions', label: 'Executions', placeholder: true },
    ...crossCutting.slice(1), // Lineage, Contract, Custom Properties
  ];

  const breadcrumb = [
    { label: 'Pipeline Services', href: '/settings/services/pipelines' },
    {
      label: pipeline.service?.name ?? '',
      href: `/service/pipelineServices/${pipeline.service?.name}`,
    },
  ];

  return (
    <EntityProvider
      actions={actions}
      data={pipeline}
      entityType="pipelines">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={pipeline}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {pipeline.scheduleInterval ? (
                  <MetadataPill
                    editable={false}
                    label="Schedule"
                    value={pipeline.scheduleInterval}
                  />
                ) : null}
                {pipeline.state ? (
                  <MetadataPill
                    editable={false}
                    label="State"
                    value={pipeline.state}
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
