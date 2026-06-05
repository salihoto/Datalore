import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { AssetList } from '@/components/entity/asset-list';
import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { useAuth } from '@/lib/auth/auth-context';
import { searchCount } from '@/lib/api/search';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  DriveDirectory,
  fetchDriveDirectory,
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

export function DriveDirectoryDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [dir, setDir] = useState<DriveDirectory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subdirCount, setSubdirCount] = useState<number | null>(null);
  const [fileCount, setFileCount] = useState<number | null>(null);

  const actions = useEntityActions('drives/directories', dir, setDir);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const d = await fetchDriveDirectory(fqn!);
        if (!cancelled) setDir(d);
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

  // Compute Subdirectories + Files counts via search.
  // We filter on parent.id / directory.id (UUIDs) — `match` on FQN is analyzer-tokenized
  // and yields false positives across sibling/ancestor paths.
  useEffect(() => {
    if (!dir) return;
    let alive = true;
    const subdirFilter = {
      query: { bool: { must: [{ term: { 'parent.id': dir.id } }] } },
    };
    const fileFilter = {
      query: { bool: { must: [{ term: { 'directory.id': dir.id } }] } },
    };
    Promise.all([
      searchCount({ filter: subdirFilter, index: 'directory' }).catch(() => 0),
      searchCount({ filter: fileFilter, index: 'file' }).catch(() => 0),
    ]).then(([s, f]) => {
      if (!alive) return;
      setSubdirCount(s);
      setFileCount(f);
    });

    return () => {
      alive = false;
    };
  }, [dir]);

  const isFollowing = useMemo(() => {
    if (!dir || !user) return false;
    const me = user.email ?? user.name;

    return (
      dir.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [dir, user]);

  const handleFollow = async () => {
    if (!dir || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('drives/directories', dir.id, userId, !isFollowing);
      const refreshed = await fetchDriveDirectory(dir.fullyQualifiedName);
      setDir(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!dir) return;
    try {
      await vote(
        'drives/directories',
        dir.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDriveDirectory(dir.fullyQualifiedName);
      setDir(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!dir) return;
    try {
      void navigator.clipboard.writeText(dir.fullyQualifiedName);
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

  if (error || !dir) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Directory not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const totalChildren =
    (subdirCount ?? 0) + (fileCount ?? 0);

  const tabs: EntityTab[] = [
    {
      key: 'children',
      label: 'Children',
      count: totalChildren || undefined,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={dir.description}
            onSave={actions.saveDescription}
          />
          <AssetList
            placeholder="Search children of this directory"
            shouldClauses={[
              { term: { 'parent.id': dir.id } },
              { term: { 'directory.id': dir.id } },
            ]}
          />
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: dir.fullyQualifiedName,
      entityType: 'directory',
    }),
  ];

  const breadcrumb = [
    { label: 'Drive Services', href: '/settings/services/drives' },
    {
      label: dir.service?.name ?? '',
      href: `/service/driveServices/${dir.service?.name}`,
    },
    ...(dir.parent
      ? [
          {
            label: dir.parent.name,
            href: `/directory/${dir.parent.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider
      actions={actions}
      data={dir}
      entityType="drives/directories">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={dir}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {dir.directoryType ? (
                  <MetadataPill
                    editable={false}
                    label="Type"
                    value={dir.directoryType}
                  />
                ) : null}
                <MetadataPill
                  editable={false}
                  label="Files"
                  value={fileCount ?? '—'}
                />
                <MetadataPill
                  editable={false}
                  label="Subdirectories"
                  value={subdirCount ?? '—'}
                />
                {dir.isShared ? (
                  <MetadataPill editable={false} label="Shared" value="Yes" />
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
