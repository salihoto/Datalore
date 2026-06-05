import { compare } from 'fast-json-patch';
import { Dispatch, SetStateAction, useCallback } from 'react';

import { JsonPatchOp, patchEntity } from '@/lib/api/patch';
import { BaseEntity } from '@/pages/entity/api';

/**
 * Returns a single `update(nextEntity)` function. Computes the JSON Patch via
 * compare(old, next), submits it, and updates local state with the server's
 * response. Mirrors the reference pattern (one handler per page, widgets
 * compose the updated entity and pass it up).
 */
export type OpsTransformer<T> = (
  ops: JsonPatchOp[],
  entity: T
) => JsonPatchOp[];

export function useEntityUpdate<T extends BaseEntity>(
  entityType: string,
  entity: T | null,
  setEntity: Dispatch<SetStateAction<T | null>>,
  transformOps?: OpsTransformer<T>
) {
  return useCallback(
    async (next: T) => {
      if (!entity) return;
      const computed = compare(entity, next) as JsonPatchOp[];
      if (computed.length === 0) return;
      const ops = transformOps ? transformOps(computed, entity) : computed;
      if (ops.length === 0) return;
      const updated = await patchEntity<T>(entityType, entity.id, ops);
      setEntity(updated);
    },
    [entityType, entity, setEntity, transformOps]
  );
}
