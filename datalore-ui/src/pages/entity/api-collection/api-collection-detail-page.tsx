import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { EntityCommonSidebar } from '@/components/entity/entity-common-sidebar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  APICollection,
  fetchAPICollection,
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

export function APICollectionDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  const [coll, setColl] = useState<APICollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('apiCollections', coll, setColl);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const c = await fetchAPICollection(fqn!);
        if (!cancelled) setColl(c);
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

  // API Collection doesn't expose `followers` field; we still expose follow but it's a no-op for now.
  const isFollowing = false;
  void user;

  const handleVote = async (type: 'up' | 'down') => {
    if (!coll) return;
    try {
      await vote(
        'apiCollections',
        coll.id,
        type === 'up' ? 'votedUp' : 'votedDown'
      );
      const refreshed = await fetchAPICollection(coll.fullyQualifiedName);
      setColl(refreshed);
    } catch {
      /* ignore */
    }
  };

  const handleCopy = () => {
    if (!coll) return;
    try {
      void navigator.clipboard.writeText(coll.fullyQualifiedName);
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

  if (error || !coll) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">API collection not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const tabs: EntityTab[] = [
    {
      key: 'endpoints',
      label: 'API Endpoints',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={coll.description}
            onSave={actions.saveDescription}
          />
          {coll.endpointURL ? (
            <Button
              asChild
              className="h-8 gap-1.5 self-start text-xs"
              size="sm"
              variant="outline">
              <a href={coll.endpointURL} rel="noreferrer" target="_blank">
                <ExternalLink className="size-3.5" />
                {coll.endpointURL}
              </a>
            </Button>
          ) : null}
          <ChildrenList
            detailLinkBase="/apiEndpoint"
            entityType="apiEndpoint"
            parentField="apiCollection.fullyQualifiedName.keyword"
            parentValue={coll.fullyQualifiedName}
            placeholder="Search endpoints in this collection"
          />
        </div>
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: coll.fullyQualifiedName,
      entityType: 'apiCollection',
      includeLineage: false,
    }),
  ];

  const breadcrumb = [
    { label: 'API Services', href: '/settings/services/apis' },
    {
      label: coll.service?.name ?? '',
      href: `/service/apiServices/${coll.service?.name}`,
    },
  ];

  return (
    <EntityProvider
      actions={actions}
      data={coll}
      entityType="apiCollections">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={coll}
        header={
          <DataAssetHeader
            extraPills={
              coll.endpointURL ? (
                <MetadataPill
                  editable={false}
                  label="Endpoint"
                  value={coll.endpointURL}
                />
              ) : null
            }
            isFollowing={isFollowing}
            onCopyFqn={handleCopy}
            onDownvote={() => handleVote('down')}
            onUpvote={() => handleVote('up')}
          />
        }
        sidebarExtras={<EntityCommonSidebar />}
        tabs={tabs}
      />
    </EntityProvider>
  );
}
