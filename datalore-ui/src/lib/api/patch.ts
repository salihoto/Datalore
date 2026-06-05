import { api } from '@/lib/api/client';

export interface JsonPatchOp {
  from?: string;
  op: 'add' | 'copy' | 'move' | 'remove' | 'replace' | 'test';
  path: string;
  value?: unknown;
}

export function patchEntity<T>(
  entityType: string,
  id: string,
  ops: JsonPatchOp[]
): Promise<T> {
  return api<T>(`/api/v1/${entityType}/${id}`, {
    body: ops,
    headers: { 'Content-Type': 'application/json-patch+json' },
    method: 'PATCH',
  });
}

export function replaceOp(path: string, value: unknown): JsonPatchOp {
  return { op: 'replace', path, value };
}

export function removeOp(path: string): JsonPatchOp {
  return { op: 'remove', path };
}

export function addOp(path: string, value: unknown): JsonPatchOp {
  return { op: 'add', path, value };
}
