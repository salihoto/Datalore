import { api } from '@/lib/api/client';
import type { BaseEntity } from '@/pages/entity/api';

/**
 * Map: entityType (as returned by search / lineage) → REST API path segment.
 * Used to build /api/v1/<path>/name/<fqn> or /api/v1/<path>/<id> URLs for any
 * supported entity. Service types live under /api/v1/services/<type>s.
 */
export const ENTITY_API_PATH: Record<string, string> = {
  apiCollection: 'apiCollections',
  apiEndpoint: 'apiEndpoints',
  apiService: 'services/apiServices',
  chart: 'charts',
  container: 'containers',
  dashboard: 'dashboards',
  dashboardService: 'services/dashboardServices',
  database: 'databases',
  databaseSchema: 'databaseSchemas',
  databaseService: 'services/databaseServices',
  dataProduct: 'dataProducts',
  directory: 'drives/directories',
  domain: 'domains',
  driveService: 'services/driveServices',
  file: 'drives/files',
  glossaryTerm: 'glossaryTerms',
  messagingService: 'services/messagingServices',
  metric: 'metrics',
  mlmodel: 'mlmodels',
  mlmodelService: 'services/mlmodelServices',
  pipeline: 'pipelines',
  pipelineService: 'services/pipelineServices',
  searchIndex: 'searchIndexes',
  searchService: 'services/searchServices',
  spreadsheet: 'drives/spreadsheets',
  storageService: 'services/storageServices',
  storedProcedure: 'storedProcedures',
  table: 'tables',
  tag: 'tags',
  topic: 'topics',
  worksheet: 'drives/worksheets',
};

export function getEntityApiPath(entityType?: string): string | null {
  if (!entityType) return null;

  return ENTITY_API_PATH[entityType] ?? null;
}

/**
 * Common fields most data-asset entities support. Some entities will reject
 * a specific field with HTTP 400; we send a broad set and let the backend
 * ignore what doesn't apply. For the few entities that strictly validate, we
 * downgrade silently below.
 */
const COMMON_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service';

/**
 * Fetch an entity by entityType + FQN with a generic field set. Used by the
 * lineage drawer to load a rich view of any node the user clicked on.
 */
export async function fetchEntityByFqn<T extends BaseEntity = BaseEntity>(
  entityType: string,
  fqn: string
): Promise<T> {
  const path = getEntityApiPath(entityType);
  if (!path) throw new Error(`Unknown entityType: ${entityType}`);
  const url = `/api/v1/${path}/name/${encodeURIComponent(fqn)}`;
  try {
    return await api<T>(`${url}?fields=${COMMON_FIELDS}`);
  } catch {
    // Some endpoints reject part of the field list — try a narrower fallback.
    return api<T>(`${url}?fields=owners,tags,domains`);
  }
}
