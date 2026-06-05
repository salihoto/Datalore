import { ChevronDown, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchTopic,
  toggleFollow,
  Topic,
  TopicSchemaField,
  vote,
} from '@/pages/entity/api';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

function SchemaRow({
  depth = 0,
  field,
}: {
  depth?: number;
  field: TopicSchemaField;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = (field.children?.length ?? 0) > 0;

  return (
    <>
      <tr className="hover:bg-accent/30 transition-colors">
        <td className="border-b px-4 py-2.5 align-top">
          <div
            className="flex items-center gap-1.5"
            style={{ paddingLeft: `${depth * 20}px` }}>
            {hasChildren ? (
              <button
                className="hover:bg-accent text-muted-foreground/70 flex size-4 items-center justify-center rounded"
                onClick={() => setOpen((v) => !v)}
                type="button">
                {open ? (
                  <ChevronDown className="size-3" />
                ) : (
                  <ChevronRight className="size-3" />
                )}
              </button>
            ) : (
              <span className="size-4" />
            )}
            <span className="text-primary text-sm font-medium">
              {field.name}
            </span>
          </div>
        </td>
        <td className="border-b px-4 py-2.5 align-top">
          <code className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[11px]">
            {field.dataType}
          </code>
        </td>
        <td className="border-b px-4 py-2.5 align-top text-sm">
          {field.description ?? (
            <span className="text-muted-foreground/70 text-xs italic">
              No description
            </span>
          )}
        </td>
        <td className="border-b px-4 py-2.5 align-top">
          {field.tags?.length ? (
            <div className="flex flex-wrap gap-1">
              {field.tags.slice(0, 2).map((t) => (
                <Badge className="text-[10px]" key={t.tagFQN} variant="secondary">
                  {t.tagFQN.split('.').slice(-1)[0]}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-muted-foreground/70 text-xs">—</span>
          )}
        </td>
      </tr>
      {hasChildren && open
        ? field.children!.map((c) => (
            <SchemaRow depth={depth + 1} field={c} key={c.name} />
          ))
        : null}
    </>
  );
}

export function TopicDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('topics', topic, setTopic);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const t = await fetchTopic(fqn!);
        if (!cancelled) setTopic(t);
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
    if (!topic || !user) return false;
    const me = user.email ?? user.name;

    return (
      topic.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [topic, user]);

  const handleFollow = async () => {
    if (!topic || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('topics', topic.id, userId, !isFollowing);
      const refreshed = await fetchTopic(topic.fullyQualifiedName);
      setTopic(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!topic) return;
    try {
      await vote('topics', topic.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchTopic(topic.fullyQualifiedName);
      setTopic(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!topic) return;
    try {
      void navigator.clipboard.writeText(topic.fullyQualifiedName);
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

  if (error || !topic) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Topic not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const fields = topic.messageSchema?.schemaFields ?? [];
  const crossCutting = buildCrossCuttingTabs({
    entityFqn: topic.fullyQualifiedName,
    entityType: 'topic',
  });

  const tabs: EntityTab[] = [
    {
      key: 'schema',
      label: 'Schema',
      count: fields.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={topic.description}
            onSave={actions.saveDescription}
          />
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Schema</span>
            <Badge variant="outline">
              {topic.messageSchema?.schemaType ?? 'Unknown'}
            </Badge>
          </div>
          <div className="bg-card overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide">
                  <th className="border-b px-4 py-2.5">Name</th>
                  <th className="border-b w-40 px-4 py-2.5">Type</th>
                  <th className="border-b px-4 py-2.5">Description</th>
                  <th className="border-b w-32 px-4 py-2.5">Tags</th>
                </tr>
              </thead>
              <tbody>
                {fields.length ? (
                  fields.map((f) => <SchemaRow field={f} key={f.name} />)
                ) : (
                  <tr>
                    <td
                      className="text-muted-foreground px-4 py-8 text-center text-sm"
                      colSpan={4}>
                      No schema fields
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
    { key: 'sample-data', label: 'Sample Data', placeholder: true },
    { key: 'config', label: 'Config', placeholder: true },
    ...crossCutting.slice(1), // Lineage, Contract, Custom Properties
  ];

  const breadcrumb = [
    { label: 'Messaging Services', href: '/settings/services/messaging' },
    {
      label: topic.service?.name ?? '',
      href: `/service/messagingServices/${topic.service?.name}`,
    },
  ];

  return (
    <EntityProvider actions={actions} data={topic} entityType="topics">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={topic}
        header={
          <DataAssetHeader
            extraPills={
              <>
                <MetadataPill
                  editable={false}
                  label="Partitions"
                  value={topic.partitions ?? '—'}
                />
                <MetadataPill
                  editable={false}
                  label="Replication Factor"
                  value={topic.replicationFactor ?? '—'}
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
