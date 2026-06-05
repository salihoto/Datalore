import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { AssetList } from '@/components/entity/asset-list';
import { DataAssetHeader } from '@/components/entity/data-asset-header';
import { Badge } from '@/components/ui/badge';
import { EntityProvider } from '@/lib/entity/entity-context';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  fetchGlossaryTerm,
  GlossaryTermEntity,
} from '@/pages/entity/api';
import { ChildrenList } from '@/pages/entity/shell/children-list';
import { DescriptionCard } from '@/pages/entity/shell/description-card';
import {
  EntityDetailShell,
  EntityTab,
  MetadataPill,
} from '@/pages/entity/shell/entity-detail-shell';
import { buildCrossCuttingTabs } from '@/pages/entity/shell/tabs/cross-cutting-tabs';

export function GlossaryTermDetailPage() {
  const { fqn } = useParams<{ fqn: string }>();
  const [term, setTerm] = useState<GlossaryTermEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actions = useEntityActions('glossaryTerms', term, setTerm);

  useEffect(() => {
    if (!fqn) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const t = await fetchGlossaryTerm(fqn!);
        if (!cancelled) setTerm(t);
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
    if (!term) return;
    try {
      void navigator.clipboard.writeText(term.fullyQualifiedName);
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

  if (error || !term) {
    return (
      <div className="bg-destructive/10 text-destructive border-destructive/40 flex flex-col items-center gap-2 rounded-xl border p-8">
        <p className="text-sm font-medium">Glossary term not found</p>
        <p className="text-xs">{error ?? 'No data returned.'}</p>
      </div>
    );
  }

  const synonymsLabel =
    term.synonyms && term.synonyms.length > 0 ? term.synonyms.join(', ') : null;

  const tabs: EntityTab[] = [
    {
      key: 'overview',
      label: 'Overview',
      render: () => (
        <div className="flex flex-col gap-4">
          <DescriptionCard
            description={term.description}
            onSave={actions.saveDescription}
          />
          {term.relatedTerms && term.relatedTerms.length > 0 ? (
            <section className="bg-card flex flex-col gap-2 rounded-xl border px-5 py-4">
              <h2 className="text-sm font-semibold">Related Terms</h2>
              <div className="flex flex-wrap gap-1.5">
                {term.relatedTerms.map((rt) => (
                  <Badge
                    className="text-[10px]"
                    key={rt.id}
                    variant="secondary">
                    {rt.displayName ?? rt.name}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ),
    },
    {
      key: 'children',
      label: 'Glossary Terms',
      count: term.children?.length,
      render: () => (
        <ChildrenList
          detailLinkBase="/glossaryTerm"
          entityType="glossaryTerm"
          parentField="parent.fullyQualifiedName.keyword"
          parentValue={term.fullyQualifiedName}
          placeholder="Search child terms"
        />
      ),
    },
    {
      key: 'assets',
      label: 'Assets',
      render: () => (
        <AssetList
          filter={[{ term: { 'tags.tagFQN': term.fullyQualifiedName } }]}
          placeholder="Search assets associated with this term"
        />
      ),
    },
    ...buildCrossCuttingTabs({
      entityFqn: term.fullyQualifiedName,
      entityType: 'glossaryTerm',
      includeLineage: false,
    }).filter((t) => t.key !== 'contract'),
  ];

  const breadcrumb = [
    { label: 'Glossaries', href: '/glossary' },
    ...(term.glossary
      ? [
          {
            label: term.glossary.name,
            href: `/glossary/${term.glossary.fullyQualifiedName}`,
          },
        ]
      : []),
    ...(term.parent
      ? [
          {
            label: term.parent.name,
            href: `/glossaryTerm/${term.parent.fullyQualifiedName}`,
          },
        ]
      : []),
  ];

  return (
    <EntityProvider actions={actions} data={term} entityType="glossaryTerms">
      <EntityDetailShell
        breadcrumb={breadcrumb}
        entity={term}
        header={
          <DataAssetHeader
            extraPills={
              <>
                {term.glossary ? (
                  <MetadataPill
                    editable={false}
                    label="Glossary"
                    value={term.glossary.name}
                  />
                ) : null}
                {synonymsLabel ? (
                  <MetadataPill
                    editable={false}
                    label="Synonyms"
                    value={synonymsLabel}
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
