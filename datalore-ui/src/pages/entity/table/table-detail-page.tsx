import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import { fetchTable, Table, toggleFollow, vote } from '@/pages/entity/api';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { TableConstraintsSection } from '@/pages/entity/shell/table-constraints-sidebar';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';
import { ColumnsTab } from './columns-tab';

function usagePercentile(table: Table): string {
  const pct = table.usageSummary?.dailyStats?.percentileRank;
  if (pct === undefined) return '0th pctile';
  const r = Math.round(pct);

  return `${r}${ordinalSuffix(r)} pctile`;
}

function ordinalSuffix(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return 'th';

  return ['th', 'st', 'nd', 'rd', 'th'][Math.min(n % 10, 4)];
}

export function TableDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [table, setTable] = useState<Table | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('tables', table, setTable);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const t = await fetchTable(fqn!);
        if (!cancelled) setTable(t);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load table');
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
    if (!table || !user) return false;
    const me = user.email ?? user.name;

    return (
      table.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [table, user]);

  const handleFollow = async () => {
    if (!table || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('tables', table.id, userId, !isFollowing);
      const refreshed = await fetchTable(table.fullyQualifiedName);
      setTable(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!table) return;
    try {
      await vote('tables', table.id, type === 'up' ? 'votedUp' : 'votedDown');
      const refreshed = await fetchTable(table.fullyQualifiedName);
      setTable(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!table) return;
    try {
      void navigator.clipboard.writeText(table.fullyQualifiedName);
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

  if (error || !table) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Table not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const crossCutting = buildCrossCuttingTabs({
    entityFqn: table.fullyQualifiedName,
    entityType: 'table',
  });
  const tabs: EntityTab[] = [
    {
      key: 'columns',
      label: 'Columns',
      count: table.columns?.length ?? 0,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={table.description}
            onSave={actions.saveDescription}
          />
          <ColumnsTab columns={table.columns ?? []} />
        </div>
      ),
    },
    crossCutting[0],
    { key: 'sample-data', label: 'Sample Data', placeholder: true },
    { key: 'queries', label: 'Queries', count: 0, placeholder: true },
    {
      key: 'data-observability',
      label: 'Data Observability',
      placeholder: true,
    },
    crossCutting[1],
    { key: 'schema-definition', label: 'Schema Definition', placeholder: true },
    crossCutting[2],
    crossCutting[3],
  ];

  const breadcrumb = [
    { label: 'Database Services', href: `/settings/services/databases` },
    {
      label: table.service?.name ?? '',
      href: `/service/databaseServices/${table.service?.name}`,
    },
    {
      label: table.database?.name ?? '',
      href: `/database/${table.database?.fullyQualifiedName}`,
    },
    {
      label: table.databaseSchema?.name ?? '',
      href: `/databaseSchema/${table.databaseSchema?.fullyQualifiedName}`,
    },
  ];

  return (
    <EntityProvider actions={actions} data={table} entityType="tables">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={table}
        header={
          <DataAssetHeader
            extraPills={
              <>
                <MetadataPill
                  editable={false}
                  label="Type"
                  value={table.tableType ?? 'Regular'}
                />
                <MetadataPill
                  editable={false}
                  label="Usage"
                  value={usagePercentile(table)}
                />
              </>
            }
            isFollowing={isFollowing}
            onCopyFqn={handleCopy}
            onDownvote={() => handleVote('down')}
            onFollow={handleFollow}
            onUpvote={() => handleVote('up')}
            showRetention
          />
        }
        sidebarExtras={
          <EntityCommonSidebar>
            <TableConstraintsSection constraints={table.tableConstraints} />
          </EntityCommonSidebar>
        }
        tabs={tabs}
      />
    </EntityProvider>
  );
}
