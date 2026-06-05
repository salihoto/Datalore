import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  Database,
  fetchDatabase,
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

export function DatabaseDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('databases', db, setDb);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const d = await fetchDatabase(fqn!);
        if (!cancelled) setDb(d);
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
    if (!db || !user) return false;
    const me = user.email ?? user.name;

    return (
      db.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [db, user]);

  const handleFollow = async () => {
    if (!db || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('databases', db.id, userId, !isFollowing);
      const refreshed = await fetchDatabase(db.fullyQualifiedName);
      setDb(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!db) return;
    try {
      await vote('databases', db.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchDatabase(db.fullyQualifiedName);
      setDb(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!db) return;
    try {
      void navigator.clipboard.writeText(db.fullyQualifiedName);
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

  if (error || !db) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Database not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const tabs: EntityTab[] = [
    {
      key: 'schemas',
      label: 'Database Schemas',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={db.description}
            onSave={actions.saveDescription}
          />
          <ChildrenList
            detailLinkBase="/databaseSchema"
            entityType="databaseSchema"
            parentField="database.name.keyword"
            parentValue={db.name}
            placeholder="Search for Schema"
          />
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: db.fullyQualifiedName,
      entityType: 'database',
      includeLineage: false,
    }),
  ];

  const breadcrumb = [
    { label: 'Database Services', href: '/settings/services/databases' },
    {
      label: db.service?.name ?? '',
      href: `/service/databaseServices/${db.service?.name}`,
    },
  ];

  return (
    <EntityProvider actions={actions} data={db} entityType="databases">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={db}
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
