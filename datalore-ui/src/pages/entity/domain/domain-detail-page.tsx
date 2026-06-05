import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { AssetList } from '@/components/entity/asset-list';
import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  DomainEntity,
  fetchDomain,
} from '@/pages/entity/api';
import { ChildrenList } from '@/pages/entity/shell/children-list';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

export function DomainDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  void user;
  const [domain, setDomain] = useState<DomainEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('domains', domain, setDomain);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const d = await fetchDomain(fqn!);
        if (!cancelled) setDomain(d);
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
    if (!domain) return;
    try {
      void navigator.clipboard.writeText(domain.fullyQualifiedName);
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

  if (error || !domain) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Domain not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const expertsLabel =
    domain.experts && domain.experts.length > 0
      ? domain.experts.map((e) => e.displayName ?? e.name).join(', ')
      : null;

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={domain.description}
            onSave={actions.saveDescription}
          />
        </div>
      ),
    },
    {
      key: 'sub-domains',
      label: 'Sub-Domains',
      count: domain.children?.length,
      render: () => (
        <ChildrenList
          detailLinkBase="/domain"
          entityType="domain"
          parentField="parent.fullyQualifiedName.keyword"
          parentValue={domain.fullyQualifiedName}
          placeholder="Search sub-domains"
        />
      ),
    },
    {
      key: 'data-products',
      label: 'Data Products',
      render: () => (
        <ChildrenList
          detailLinkBase="/dataProduct"
          entityType="dataProduct"
          parentField="domains.fullyQualifiedName.keyword"
          parentValue={domain.fullyQualifiedName}
          placeholder="Search data products in this domain"
        />
      ),
    },
    {
      key: 'assets',
      label: 'Assets',
      render: () => (
        <AssetList
          filter={[{ term: { 'domains.id': domain.id } }]}
          placeholder="Search assets in this domain"
        />
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: domain.fullyQualifiedName,
      entityType: 'domain',
      includeLineage: false,
    }).filter((t) => t.key !== 'contract'),
  ];

  const breadcrumb = [
    { label: 'Domains', href: '/governance/domains' },
    ...(domain.parent
      ? [
          {
            label: domain.parent.name,
            href: `/domain/${domain.parent.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider actions={actions} data={domain} entityType="domains">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={domain}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {domain.domainType ? (
                  <MetadataPill
                    editable={false}
                    label="Domain Type"
                    value={domain.domainType}
                  />
                ) : null}
                {expertsLabel ? (
                  <MetadataPill
                    editable={false}
                    label="Experts"
                    value={expertsLabel}
                  />
                ) : null}
              </>
            }
            onCopyFqn={handleCopy}
            showCertification={false}
            showDomain={false}
            showTier={false}
          />
        }
        tabs={tabs}
      />
    </EntityProvider>
  );
}
