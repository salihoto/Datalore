import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  DatabaseSchema,
  fetchDatabaseSchema,
  toggleFollow,
  vote,
} from '@/pages/entity/api';
import { ChildrenList } from '@/pages/entity/shell/children-list';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

export function DatabaseSchemaDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [schema, setSchema] = useState<DatabaseSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('databaseSchemas', schema, setSchema);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const s = await fetchDatabaseSchema(fqn!);
        if (!cancelled) setSchema(s);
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
    if (!schema || !user) return false;
    const me = user.email ?? user.name;

    return (
      schema.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [schema, user]);

  const handleFollow = async () => {
    if (!schema || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('databaseSchemas', schema.id, userId, !isFollowing);
      const refreshed = await fetchDatabaseSchema(schema.fullyQualifiedName);
      setSchema(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!schema) return;
    try {
      await vote(
        'databaseSchemas',
        schema.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDatabaseSchema(schema.fullyQualifiedName);
      setSchema(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!schema) return;
    try {
      void navigator.clipboard.writeText(schema.fullyQualifiedName);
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

  if (error || !schema) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Schema not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const tabs: EntityTab[] = [
    {
      key: 'tables',
      label: 'Tables',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={schema.description}
            onSave={actions.saveDescription}
          />
          <ChildrenList
            detailLinkBase="/table"
            entityType="table"
            parentField="databaseSchema.name.keyword"
            parentValue={schema.name}
            placeholder="Search for Table"
          />
        </div>
      ),
    },
    {
      key: 'stored-procedures',
      label: 'Stored Procedures',
      render: () => (
        <ChildrenList
          detailLinkBase="/storedProcedure"
          entityType="storedProcedure"
          parentField="databaseSchema.name.keyword"
          parentValue={schema.name}
          placeholder="Search for Stored Procedure"
        />
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: schema.fullyQualifiedName,
      entityType: 'databaseSchema',
      includeLineage: false,
    }),
  ];

  const breadcrumb = [
    { label: 'Database Services', href: '/settings/services/databases' },
    {
      label: schema.service?.name ?? '',
      href: `/service/databaseServices/${schema.service?.name}`,
    },
    {
      label: schema.database?.name ?? '',
      href: `/database/${schema.database?.fullyQualifiedName}`,
    },
  ];

  return (
    <EntityProvider
      actions={actions}
      data={schema}
      entityType="databaseSchemas">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={schema}
        header={
          <DataAssetHeader
            isFollowing={isFollowing}
            onCopyFqn={handleCopy}
            onDownvote={() => handleVote('down')}
            onFollow={handleFollow}
            onUpvote={() => handleVote('up')}
            showRetention
          />
        }
        sidebarExtras={<EntityCommonSidebar />}
        tabs={tabs}
      />
    </EntityProvider>
  );
}
