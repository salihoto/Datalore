import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { AssetList } from '@/components/entity/asset-list';
import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import { fetchTag, TagEntity } from '@/pages/entity/api';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';

export function TagDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const [tag, setTag] = useState<TagEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('tags', tag, setTag);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const t = await fetchTag(fqn!);
        if (!cancelled) setTag(t);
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

  const handleCopy = () => {
    if (!tag) return;
    try {
      void navigator.clipboard.writeText(tag.fullyQualifiedName);
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-muted h-4 w-64 animate-pulse rounded" />
        <div className="bg-muted h-12 w-96 animate-pulse rounded" />
        <div className="bg-muted h-64 w-full animate-pulse rounded" />
      </div>
    );
  }

  if (error || !tag) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Tag not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <DescriptionCard
          description={tag.description}
          onSave={actions.saveDescription}
        />
      ),
    },
    {
      key: 'assets',
      label: 'Assets',
      render: () => (
        <AssetList
          filter={[{ term: { 'tags.tagFQN': tag.fullyQualifiedName } }]}
          placeholder="Search assets tagged with this"
        />
      ),
    },
  ];

  const breadcrumb = [
    { label: 'Classifications', href: '/governance/classifications' },
    ...(tag.classification
      ? [
          {
            label: tag.classification.name,
            href: `/classification/${tag.classification.fullyQualifiedName ?? tag.classification.name}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider actions={actions} data={tag} entityType="tags">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={tag}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {tag.classification ? (
                  <MetadataPill
                    editable={false}
                    label="Classification"
                    value={tag.classification.name}
                  />
                ) : null}
                {tag.provider ? (
                  <MetadataPill
                    editable={false}
                    label="Provider"
                    value={tag.provider}
                  />
                ) : null}
                {tag.mutuallyExclusive ? (
                  <MetadataPill
                    editable={false}
                    label="Mutually Exclusive"
                    value="Yes"
                  />
                ) : null}
                {tag.deprecated ? (
                  <MetadataPill
                    editable={false}
                    label="Deprecated"
                    value="Yes"
                  />
                ) : null}
                {tag.disabled ? (
                  <MetadataPill editable={false} label="Disabled" value="Yes" />
                ) : null}
              </>
            }
            onCopyFqn={handleCopy}
            showCertification={false}
            showDomain={false}
            showOwners={false}
            showTier={false}
          />
        }
        tabs={tabs}
      />
    </EntityProvider>
  );
}
