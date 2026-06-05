import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { AssetList } from '@/components/entity/asset-list';
import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { useAuth } from '@/lib/auth/auth-context';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import { DataProduct, fetchDataProduct } from '@/pages/entity/api';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

export function DataProductDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const { user } = useAuth();
  void user;
  const [dp, setDp] = useState<DataProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('dataProducts', dp, setDp);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const d = await fetchDataProduct(fqn!);
        if (!cancelled) setDp(d);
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
    if (!dp) return;
    try {
      void navigator.clipboard.writeText(dp.fullyQualifiedName);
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

  if (error || !dp) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Data product not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const expertsLabel =
    dp.experts && dp.experts.length > 0
      ? dp.experts.map((e) => e.displayName ?? e.name).join(', ')
      : null;

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <DescriptionCard
          description={dp.description}
          onSave={actions.saveDescription}
        />
      ),
    },
    {
      key: 'assets',
      label: 'Assets',
      count: dp.assets?.length,
      render: () => (
        <AssetList
          filter={[{ term: { 'dataProducts.id': dp.id } }]}
          placeholder="Search assets in this data product"
        />
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: dp.fullyQualifiedName,
      entityType: 'dataProduct',
      includeLineage: false,
    }).filter((t) => t.key !== 'contract'),
  ];

  const breadcrumb = [
    { label: 'Data Products', href: '/governance/data-products' },
    ...(dp.domains && dp.domains.length > 0
      ? [
          {
            label: dp.domains[0].name,
            href: `/domain/${dp.domains[0].fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider actions={actions} data={dp} entityType="dataProducts">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={dp}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {dp.lifecycleStage ? (
                  <MetadataPill
                    editable={false}
                    label="Lifecycle Stage"
                    value={dp.lifecycleStage}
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
            showTier={false}
          />
        }
        tabs={tabs}
      />
    </EntityProvider>
  );
}
