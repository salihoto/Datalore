import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import { OpsTransformer } from '@/lib/entity/use-entity-update';
import {
  DriveFile,
  fetchDriveFile,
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

function formatBytes(b?: number): string | null {
  if (b === undefined) return null;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(2)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(2)} MB`;

  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function DriveFileDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [file, setFile] = useState<DriveFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Workaround for OpenMetadata 1.12.8 backend bug: PATCH on /drives/files/{id}
  // throws NPE if `columns` is null on the existing entity. Prepending an
  // `add /columns []` op initializes the list and unblocks the patch.
  const fileTransformOps: OpsTransformer<DriveFile> = (ops, entity) => {
    if (entity.columns == null) {
      return [{ op: 'add', path: '/columns', value: [] }, ...ops];
    }

    return ops;
  };

  const actions = useEntityActions(
    'drives/files',
    file,
    setFile,
    fileTransformOps
  );

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const f = await fetchDriveFile(fqn!);
        if (!cancelled) setFile(f);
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
    if (!file || !user) return false;
    const me = user.email ?? user.name;

    return (
      file.followers?.some(
        (f) => f.name === user.name || f.fullyQualifiedName === me
      ) ?? false
    );
  }, [file, user]);

  const handleFollow = async () => {
    if (!file || !user) return;
    const userId = (user as { id?: string }).id;
    if (!userId) return;
    try {
      await toggleFollow('drives/files', file.id, userId, !isFollowing);
      const refreshed = await fetchDriveFile(file.fullyQualifiedName);
      setFile(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!file) return;
    try {
      await vote(
        'drives/files',
        file.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchDriveFile(file.fullyQualifiedName);
      setFile(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!file) return;
    try {
      void navigator.clipboard.writeText(file.fullyQualifiedName);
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

  if (error || !file) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">File not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const cols = file.columns ?? [];
  const sizeLabel = formatBytes(file.size);

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={file.description}
            onSave={actions.saveDescription}
          />
          <section className="bg-card flex flex-col gap-2 rounded-xl border px-5 py-4">
            <h2 className="text-sm font-semibold">File Info</h2>
            <dl className="text-muted-foreground grid grid-cols-[10rem_1fr] gap-x-3 gap-y-1.5 text-xs">
              {file.fileType ? (
                <>
                  <dt>File Type</dt>
                  <dd className="text-foreground font-medium">
                    {file.fileType}
                  </dd>
                </>
              ) : null}
              {file.fileExtension ? (
                <>
                  <dt>Extension</dt>
                  <dd className="text-foreground font-medium">
                    {file.fileExtension}
                  </dd>
                </>
              ) : null}
              {file.mimeType ? (
                <>
                  <dt>MIME Type</dt>
                  <dd className="text-foreground font-mono text-[11px]">
                    {file.mimeType}
                  </dd>
                </>
              ) : null}
              {sizeLabel ? (
                <>
                  <dt>Size</dt>
                  <dd className="text-foreground font-medium">{sizeLabel}</dd>
                </>
              ) : null}
              {file.path ? (
                <>
                  <dt>Path</dt>
                  <dd className="text-foreground font-mono text-[11px]">
                    {file.path}
                  </dd>
                </>
              ) : null}
              {file.fileVersion ? (
                <>
                  <dt>Version</dt>
                  <dd className="text-foreground font-medium">
                    {file.fileVersion}
                  </dd>
                </>
              ) : null}
              {file.checksum ? (
                <>
                  <dt>Checksum</dt>
                  <dd className="text-foreground font-mono text-[11px] truncate">
                    {file.checksum}
                  </dd>
                </>
              ) : null}
            </dl>
            {file.downloadLink || file.webViewLink ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {file.webViewLink ? (
                  <Button
                    asChild
                    className="h-8 gap-1.5 text-xs"
                    size="sm"
                    variant="outline">
                    <a
                      href={file.webViewLink}
                      rel="noreferrer"
                      target="_blank">
                      <ExternalLink className="size-3.5" />
                      Open in Drive
                    </a>
                  </Button>
                ) : null}
                {file.downloadLink ? (
                  <Button
                    asChild
                    className="h-8 gap-1.5 text-xs"
                    size="sm"
                    variant="outline">
                    <a
                      href={file.downloadLink}
                      rel="noreferrer"
                      target="_blank">
                      Download
                    </a>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      ),
    },
    {
      key: 'schema',
      label: 'Schema',
      count: cols.length,
      render: () => (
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
                    No schema columns. This file has no tabular content.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: file.fullyQualifiedName,
      entityType: 'file',
    }),
  ];

  const breadcrumb = [
    { label: 'Drive Services', href: '/settings/services/drives' },
    {
      label: file.service?.name ?? '',
      href: `/service/driveServices/${file.service?.name}`,
    },
    ...(file.directory
      ? [
          {
            label: file.directory.name,
            href: `/directory/${file.directory.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider actions={actions} data={file} entityType="drives/files">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={file}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {file.fileType ? (
                  <MetadataPill
                    editable={false}
                    label="File Type"
                    value={file.fileType}
                  />
                ) : null}
                {sizeLabel ? (
                  <MetadataPill
                    editable={false}
                    label="Size"
                    value={sizeLabel}
                  />
                ) : null}
                {file.isShared ? (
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
