import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  DriveSpreadsheet,
  fetchDriveSpreadsheet,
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

function formatBytes(b?: number): string | null {
  if (b === undefined) return null;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(2)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(2)} MB`;

  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function DriveSpreadsheetDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [sheet, setSheet] = useState<DriveSpreadsheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('drives/spreadsheets', sheet, setSheet);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const s = await fetchDriveSpreadsheet(fqn!);
        if (!cancelled) setSheet(s);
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
    if (!sheet || !user) return false;
    const me = user.email ?? user.name;

    return (
      sheet.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [sheet, user]);

  const handleFollow = async () => {
    if (!sheet || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('drives/spreadsheets', sheet.id, userId, !isFollowing);
      const refreshed = await fetchDriveSpreadsheet(sheet.fullyQualifiedName);
      setSheet(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!sheet) return;
    try {
      await vote(
        'drives/spreadsheets',
        sheet.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDriveSpreadsheet(sheet.fullyQualifiedName);
      setSheet(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!sheet) return;
    try {
      void navigator.clipboard.writeText(sheet.fullyQualifiedName);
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

  if (error || !sheet) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Spreadsheet not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const sizeLabel = formatBytes(sheet.size);

  const tabs: EntityTab[] = [
    {
      key: 'worksheets',
      label: 'Worksheets',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={sheet.description}
            onSave={actions.saveDescription}
          />
          <ChildrenList
            detailLinkBase="/worksheet"
            entityType="worksheet"
            parentField="spreadsheet.fullyQualifiedName.keyword"
            parentValue={sheet.fullyQualifiedName}
            placeholder="Search worksheets in this spreadsheet"
          />
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: sheet.fullyQualifiedName,
      entityType: 'spreadsheet',
    }),
  ];

  const breadcrumb = [
    { label: 'Drive Services', href: '/settings/services/drives' },
    {
      label: sheet.service?.name ?? '',
      href: `/service/driveServices/${sheet.service?.name}`,
    },
    ...(sheet.directory
      ? [
          {
            label: sheet.directory.name,
            href: `/directory/${sheet.directory.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider
      actions={actions}
      data={sheet}
      entityType="drives/spreadsheets">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={sheet}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {sizeLabel ? (
                  <MetadataPill
                    editable={false}
                    label="Size"
                    value={sizeLabel}
                  />
                ) : null}
                {sheet.mimeType ? (
                  <MetadataPill
                    editable={false}
                    label="MIME Type"
                    value={sheet.mimeType}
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
