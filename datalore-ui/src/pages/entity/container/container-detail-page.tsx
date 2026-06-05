import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  Container,
  fetchContainer,
  toggleFollow,
  vote,
} from '@/pages/entity/api';
import { ChildrenList } from '@/pages/entity/shell/children-list';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

function formatBytes(b?: number): string {
  if (!b) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(2)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(2)} MB`;

  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function ContainerDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [container, setContainer] = useState<Container | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('containers', container, setContainer);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const c = await fetchContainer(fqn!);
        if (!cancelled) setContainer(c);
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
    if (!container || !user) return false;
    const me = user.email ?? user.name;

    return (
      container.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [container, user]);

  const handleFollow = async () => {
    if (!container || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('containers', container.id, userId, !isFollowing);
      const refreshed = await fetchContainer(container.fullyQualifiedName);
      setContainer(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!container) return;
    try {
      await vote(
        'containers',
        container.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchContainer(container.fullyQualifiedName);
      setContainer(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!container) return;
    try {
      void navigator.clipboard.writeText(container.fullyQualifiedName);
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

  if (error || !container) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Container not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const columns = container.dataModel?.columns ?? [];

  const tabs: EntityTab[] = [
    {
      key: 'schema',
      label: 'Schema',
      count: columns.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={container.description}
            onSave={actions.saveDescription}
          />
          <div className="bg-card overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide">
                  <th className="border-b px-4 py-2.5">Name</th>
                  <th className="border-b w-32 px-4 py-2.5">Type</th>
                  <th className="border-b px-4 py-2.5">Description</th>
                  <th className="border-b w-32 px-4 py-2.5">Tags</th>
                </tr>
              </thead>
              <tbody>
                {columns.length ? (
                  columns.map((c) => (
                    <tr className="hover:bg-accent/30" key={c.name}>
                      <td className="border-b px-4 py-2.5">
                        <span className="text-primary text-sm font-medium">
                          {c.name}
                        </span>
                      </td>
                      <td className="border-b px-4 py-2.5">
                        <code className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[11px]">
                          {c.dataTypeDisplay ?? c.dataType}
                        </code>
                      </td>
                      <td className="border-b px-4 py-2.5 text-sm">
                        {c.description ?? (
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
                      No schema defined
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    {
      key: 'children',
      label: 'Children',
      render: () => (
        <ChildrenList
          detailLinkBase="/container"
          entityType="container"
          parentField="parent.fullyQualifiedName.keyword"
          parentValue={container.fullyQualifiedName}
          placeholder="Search for child container"
        />
      ),
    },
    { key: 'sample-data', label: 'Sample Data', placeholder: true },
    ...buildCrossCuttingTabs({
      entityFqn: container.fullyQualifiedName,
      entityType: 'container',
    }),
  ];

  const breadcrumb = [
    { label: 'Storage Services', href: '/settings/services/storages' },
    {
      label: container.service?.name ?? '',
      href: `/service/storageServices/${container.service?.name}`,
    },
    ...(container.parent
      ? [
          {
            label: container.parent.name,
            href: `/container/${container.parent.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider
      actions={actions}
      data={container}
      entityType="containers">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={container}
        header={
          <DataAssetHeader
            extraPills={
              <>
                <MetadataPill
                  editable={false}
                  label="Partitioned"
                  value={container.dataModel?.isPartitioned ? 'Yes' : 'No'}
                />
                <MetadataPill
                  editable={false}
                  label="Number of Objects"
                  value={container.numberOfObjects?.toLocaleString() ?? '—'}
                />
                <MetadataPill
                  editable={false}
                  label="Size"
                  value={formatBytes(container.size)}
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
