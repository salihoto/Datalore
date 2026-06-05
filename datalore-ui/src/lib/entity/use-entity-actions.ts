import { Dispatch, SetStateAction, useMemo } from 'react';

import {
  AssetCertification,
  BaseEntity,
  EntityRef,
  TagLabel,
} from '@/pages/entity/api';
import { OpsTransformer, useEntityUpdate } from './use-entity-update';

const TIER_PREFIX = 'Tier.';

export interface EntityActions {
  saveCertification: (label: TagLabel | null) => Promise<void>;
  saveDataProducts: (refs: EntityRef[]) => Promise<void>;
  saveDescription: (description: string) => Promise<void>;
  saveDomain: (ref: EntityRef | null) => Promise<void>;
  saveGlossaryTerms: (terms: TagLabel[]) => Promise<void>;
  saveOwner: (ref: EntityRef | null) => Promise<void>;
  saveRetentionPeriod: (value: string | null) => Promise<void>;
  saveTags: (tags: TagLabel[]) => Promise<void>;
  saveTier: (label: TagLabel | null) => Promise<void>;
}

/**
 * Builds the standard set of field-level save handlers on top of useEntityUpdate.
 * Each handler composes the next entity and delegates to update(); compare()
 * inside use-entity-update auto-builds the JSON Patch.
 */
export function useEntityActions<T extends BaseEntity>(
  entityType: string,
  entity: T | null,
  setEntity: Dispatch<SetStateAction<T | null>>,
  transformOps?: OpsTransformer<T>
): EntityActions {
  const update = useEntityUpdate<T>(entityType, entity, setEntity, transformOps);

  return useMemo(() => {
    function splitTags(tags?: TagLabel[]) {
      const classification: TagLabel[] = [];
      const glossary: TagLabel[] = [];
      let tier: TagLabel | undefined;
      for (const t of tags ?? []) {
        if (t.tagFQN.startsWith(TIER_PREFIX)) tier = t;
        else if (t.source === 'Glossary') glossary.push(t);
        else classification.push(t);
      }

      return { classification, glossary, tier };
    }

    return {
      saveOwner: async (ref) => {
        if (!entity) return;
        await update({ ...entity, owners: ref ? [ref] : [] });
      },
      saveDomain: async (ref) => {
        if (!entity) return;
        await update({ ...entity, domains: ref ? [ref] : [] });
      },
      saveDataProducts: async (refs) => {
        if (!entity) return;
        await update({ ...entity, dataProducts: refs });
      },
      saveTags: async (next) => {
        if (!entity) return;
        const split = splitTags(entity.tags);
        const merged = [
          ...split.glossary,
          ...(split.tier ? [split.tier] : []),
          ...next,
        ];
        await update({ ...entity, tags: merged });
      },
      saveGlossaryTerms: async (next) => {
        if (!entity) return;
        const split = splitTags(entity.tags);
        const merged = [
          ...split.classification,
          ...(split.tier ? [split.tier] : []),
          ...next,
        ];
        await update({ ...entity, tags: merged });
      },
      saveTier: async (label) => {
        if (!entity) return;
        const split = splitTags(entity.tags);
        const merged = [
          ...split.classification,
          ...split.glossary,
          ...(label ? [label] : []),
        ];
        await update({ ...entity, tags: merged });
      },
      saveCertification: async (label) => {
        if (!entity) return;
        const value: AssetCertification | undefined = label
          ? { appliedDate: Date.now(), tagLabel: label }
          : undefined;
        await update({ ...entity, certification: value });
      },
      saveDescription: async (description) => {
        if (!entity) return;
        await update({ ...entity, description });
      },
      saveRetentionPeriod: async (value) => {
        if (!entity) return;
        const next = {
          ...entity,
          retentionPeriod: value ?? undefined,
        } as T;
        await update(next);
      },
    };
  }, [entity, update]);
}
