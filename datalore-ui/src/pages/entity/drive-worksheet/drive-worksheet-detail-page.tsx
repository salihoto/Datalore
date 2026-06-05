import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  DriveWorksheet,
  fetchDriveWorksheet,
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

export function DriveWorksheetDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [ws, setWs] = useState<DriveWorksheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('drives/worksheets', ws, setWs);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const w = await fetchDriveWorksheet(fqn!);
        if (!cancelled) setWs(w);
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
    if (!ws || !user) return false;
    const me = user.email ?? user.name;

    return (
      ws.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [ws, user]);

  const handleFollow = async () => {
    if (!ws || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('drives/worksheets', ws.id, userId, !isFollowing);
      const refreshed = await fetchDriveWorksheet(ws.fullyQualifiedName);
      setWs(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!ws) return;
    try {
      await vote(
        'drives/worksheets',
        ws.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDriveWorksheet(ws.fullyQualifiedName);
      setWs(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!ws) return;
    try {
      void navigator.clipboard.writeText(ws.fullyQualifiedName);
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

  if (error || !ws) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Worksheet not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const cols = ws.columns ?? [];

  const tabs: EntityTab[] = [
    {
      key: 'schema',
      label: 'Schema',
      count: cols.length,
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={ws.description}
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
                {cols.length ? (
                  cols.map((c) => (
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
                      No columns defined
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: ws.fullyQualifiedName,
      entityType: 'worksheet',
    }),
  ];

  const breadcrumb = [
    { label: 'Drive Services', href: '/settings/services/drives' },
    {
      label: ws.service?.name ?? '',
      href: `/service/driveServices/${ws.service?.name}`,
    },
    ...(ws.spreadsheet
      ? [
          {
            label: ws.spreadsheet.name,
            href: `/spreadsheet/${ws.spreadsheet.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider
      actions={actions}
      data={ws}
      entityType="drives/worksheets">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={ws}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {ws.isHidden ? (
                  <MetadataPill editable={false} label="Hidden" value="Yes" />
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
