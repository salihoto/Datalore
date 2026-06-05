import { api } from '@/lib/api/client';

export interface LineageEntity {
  deleted?: boolean;
  displayName?: string;
  entityType?: string;
  fullyQualifiedName: string;
  id: string;
  name?: string;
  owners?: { displayName?: string; id: string; name: string }[];
  serviceType?: string;
  tags?: { tagFQN: string }[];
  type?: string;
}

export interface LineageNode {
  entity: LineageEntity;
}

export interface LineageEdgeEntity {
  fqnHash?: string;
  fullyQualifiedName: string;
  id: string;
  type: string;
}

export interface LineageEdge {
  columns?: Array<{ fromColumns?: string[]; toColumn?: string }>;
  description?: string;
  fromEntity: LineageEdgeEntity;
  toEntity: LineageEdgeEntity;
}

export interface PlatformLineageResponse {
  /** Map keyed by "fromFqn--->toFqn". Backend may return 0 (number) when empty. */
  downstreamEdges?: Record<string, LineageEdge> | number;
  /** Map keyed by entity FQN. */
  nodes: Record<string, LineageNode>;
  /** Map keyed by "fromFqn--->toFqn". Backend may return 0 (number) when empty. */
  upstreamEdges?: Record<string, LineageEdge> | number;
}

export type LineageView = 'service' | 'entity' | 'domain' | 'dataProduct';

export interface PlatformLineageOpts {
  downstreamDepth?: number;
  fqn?: string;
  includeDeleted?: boolean;
  size?: number;
  upstreamDepth?: number;
  view?: LineageView;
}

export function fetchPlatformLineage(
  opts: PlatformLineageOpts = {}
): Promise<PlatformLineageResponse> {
  const sp = new URLSearchParams();
  sp.set('view', opts.view ?? 'service');
  sp.set('upstreamDepth', String(opts.upstreamDepth ?? 2));
  sp.set('downstreamDepth', String(opts.downstreamDepth ?? 2));
  sp.set('includeDeleted', String(opts.includeDeleted ?? false));
  sp.set('size', String(opts.size ?? 50));
  if (opts.fqn) sp.set('fqn', opts.fqn);

  return api<PlatformLineageResponse>(
    `/api/v1/lineage/getPlatformLineage?${sp.toString()}`
  );
}

export function fetchEntityLineage(
  entityType: string,
  entityId: string,
  opts: { downstreamDepth?: number; upstreamDepth?: number } = {}
): Promise<PlatformLineageResponse & { entity?: LineageEntity }> {
  const sp = new URLSearchParams();
  sp.set('upstreamDepth', String(opts.upstreamDepth ?? 2));
  sp.set('downstreamDepth', String(opts.downstreamDepth ?? 2));

  return api(`/api/v1/lineage/${entityType}/${entityId}?${sp.toString()}`);
}

/**
 * Entity lineage response — different shape from platform:
 *  - `nodes` is an array of entities (top-level fields, no `.entity` wrap)
 *  - edges have `fromEntity`/`toEntity` as ID strings (not objects)
 */
interface EntityLineageRaw {
  downstreamEdges?: Array<{
    fromEntity: string;
    lineageDetails?: unknown;
    toEntity: string;
  }>;
  entity?: LineageEntity;
  nodes?: LineageEntity[];
  upstreamEdges?: Array<{
    fromEntity: string;
    lineageDetails?: unknown;
    toEntity: string;
  }>;
}

function normalizeEntityLineage(
  raw: EntityLineageRaw
): PlatformLineageResponse & { entity?: LineageEntity } {
  const allEntities = [...(raw.nodes ?? [])];
  if (raw.entity) allEntities.push(raw.entity);

  const nodes: Record<string, LineageNode> = {};
  const byId = new Map<string, LineageEntity>();
  for (const e of allEntities) {
    if (!nodes[e.fullyQualifiedName]) {
      nodes[e.fullyQualifiedName] = { entity: e };
    }
    byId.set(e.id, e);
  }

  function buildEdges(
    raws: Array<{ fromEntity: string; toEntity: string }> | undefined
  ): Record<string, LineageEdge> {
    const out: Record<string, LineageEdge> = {};
    for (const r of raws ?? []) {
      const fromEntity = byId.get(r.fromEntity);
      const toEntity = byId.get(r.toEntity);
      if (!fromEntity || !toEntity) continue;
      const key = `${fromEntity.fullyQualifiedName}--->${toEntity.fullyQualifiedName}`;
      out[key] = {
        fromEntity: {
          fullyQualifiedName: fromEntity.fullyQualifiedName,
          id: fromEntity.id,
          type: fromEntity.type ?? fromEntity.entityType ?? 'entity',
        },
        toEntity: {
          fullyQualifiedName: toEntity.fullyQualifiedName,
          id: toEntity.id,
          type: toEntity.type ?? toEntity.entityType ?? 'entity',
        },
      };
    }

    return out;
  }

  return {
    downstreamEdges: buildEdges(raw.downstreamEdges),
    entity: raw.entity,
    nodes,
    upstreamEdges: buildEdges(raw.upstreamEdges),
  };
}

export async function fetchEntityLineageByFqn(
  entityType: string,
  fqn: string,
  opts: { downstreamDepth?: number; upstreamDepth?: number } = {}
): Promise<PlatformLineageResponse & { entity?: LineageEntity }> {
  const sp = new URLSearchParams();
  sp.set('upstreamDepth', String(opts.upstreamDepth ?? 2));
  sp.set('downstreamDepth', String(opts.downstreamDepth ?? 2));
  const raw = await api<EntityLineageRaw>(
    `/api/v1/lineage/${entityType}/name/${encodeURIComponent(fqn)}?${sp.toString()}`
  );

  return normalizeEntityLineage(raw);
}

/** Normalize the dict-or-number shape into a flat array of edges. */
export function edgesAsArray(
  edges: Record<string, LineageEdge> | number | undefined
): LineageEdge[] {
  if (!edges || typeof edges === 'number') return [];

  return Object.values(edges);
}
