import { ReactNode, useMemo } from 'react';

import { EntityReferencePicker } from '@/components/entity/pickers/entity-reference-picker';
import { PlusTrigger } from '@/components/entity/pickers/plus-trigger';
import { TagPicker } from '@/components/entity/pickers/tag-picker';
import { useEntity } from '@/lib/entity/entity-context';
import { BaseEntity, TagLabel } from '@/pages/entity/api';
import {
  DataProductsSection,
  GlossaryTermsSection,
  TagsSection,
} from '@/pages/entity/shell/entity-sidebar';

const TIER_PREFIX = 'Tier.';

function splitTags(tags?: TagLabel[]) {
  const classification: TagLabel[] = [];
  const glossary: TagLabel[] = [];
  for (const t of tags ?? []) {
    if (t.tagFQN.startsWith(TIER_PREFIX)) continue;
    if (t.source === 'Glossary') glossary.push(t);
    else classification.push(t);
  }

  return { classification, glossary };
}

export function EntityCommonSidebar({ children }: { children?: ReactNode }) {
  const { actions, data: entity } = useEntity<BaseEntity>();
  const split = useMemo(() => splitTags(entity.tags), [entity.tags]);

  const dataProductsDomainFqn = entity.domains?.[0]?.fullyQualifiedName;
  const dataProductFilter = dataProductsDomainFqn
    ? {
        query: {
          bool: {
            must: [
              {
                term: {
                  'domain.fullyQualifiedName.keyword': dataProductsDomainFqn,
                },
              },
            ],
          },
        },
      }
    : undefined;

  return (
    <>
      <DataProductsSection
        addAction={
          dataProductsDomainFqn ? (
            <EntityReferencePicker
              defaultType="dataProduct"
              filter={dataProductFilter}
              onSave={actions.saveDataProducts}
              searchIndex="dataProduct"
              selected={entity.dataProducts ?? []}
              title="Data Products">
              <PlusTrigger />
            </EntityReferencePicker>
          ) : null
        }
        empty={
          dataProductsDomainFqn
            ? 'No data products added'
            : 'Select a domain to add data product.'
        }
        products={entity.dataProducts}
      />
      <TagsSection
        addAction={
          <TagPicker
            excludeFqnPrefixes={['Certification.', 'Tier.']}
            onSave={actions.saveTags}
            selected={split.classification}
            source="Classification"
            title="Tags">
            <PlusTrigger />
          </TagPicker>
        }
        tags={split.classification}
      />
      <GlossaryTermsSection
        addAction={
          <TagPicker
            onSave={actions.saveGlossaryTerms}
            selected={split.glossary}
            source="Glossary"
            title="Glossary Term">
            <PlusTrigger />
          </TagPicker>
        }
        terms={split.glossary}
      />
      {children}
    </>
  );
}
