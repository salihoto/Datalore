import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { CodeViewer } from '@/components/ui/code-viewer';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchStoredProcedure,
  StoredProcedure,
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

export function StoredProcedureDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [sp, setSp] = useState<StoredProcedure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('storedProcedures', sp, setSp);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchStoredProcedure(fqn!);
        if (!cancelled) setSp(data);
      } catch (err) {
        if (!cancelled)
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load stored procedure'
          );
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
    if (!sp || !user) return false;
    const me = user.email ?? user.name;

    return (
      sp.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [sp, user]);

  const handleFollow = async () => {
    if (!sp || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('storedProcedures', sp.id, userId, !isFollowing);
      const refreshed = await fetchStoredProcedure(sp.fullyQualifiedName);
      setSp(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!sp) return;
    try {
      await vote(
        'storedProcedures',
        sp.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchStoredProcedure(sp.fullyQualifiedName);
      setSp(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!sp) return;
    try {
      void navigator.clipboard.writeText(sp.fullyQualifiedName);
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
        <div className="bg-muted h-96 w-full animate-pulse rounded" />
      </div>
    );
  }

  if (error || !sp) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Stored procedure not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const crossCutting = buildCrossCuttingTabs({
    entityFqn: sp.fullyQualifiedName,
    entityType: 'storedProcedure',
  });
  const tabs: EntityTab[] = [
    {
      key: 'code',
      label: 'Code',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={sp.description}
            onSave={actions.saveDescription}
          />
          {sp.storedProcedureCode?.code ? (
            <CodeViewer
              code={sp.storedProcedureCode.code}
              language={sp.storedProcedureCode.language ?? 'SQL'}
            />
          ) : (
            <div className="bg-card text-muted-foreground rounded-xl border px-5 py-8 text-center text-sm">
              No code available for this stored procedure.
            </div>
          )}
        </div>
      ),
    },
    crossCutting[0],
    crossCutting[1],
    crossCutting[2],
    crossCutting[3],
  ];

  const breadcrumb = [
    { label: 'Database Services', href: `/settings/services/databases` },
    {
      label: sp.service?.name ?? '',
      href: `/service/databaseServices/${sp.service?.name}`,
    },
    {
      label: sp.database?.name ?? '',
      href: `/database/${sp.database?.fullyQualifiedName}`,
    },
    {
      label: sp.databaseSchema?.name ?? '',
      href: `/databaseSchema/${sp.databaseSchema?.fullyQualifiedName}`,
    },
  ];

  return (
    <EntityProvider
      actions={actions}
      data={sp}
      entityType="storedProcedures">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={sp}
        header={
          <DataAssetHeader
            extraPills={
              <MetadataPill
                editable={false}
                label="Type"
                value={sp.storedProcedureType ?? 'StoredProcedure'}
              />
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
