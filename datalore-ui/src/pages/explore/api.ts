import { searchQuery, SearchHit, totalHits } from '@/pages/my-data/api';

export interface ExploreSearchResult {
  aggregations: Record<string, FacetBucket[]>;
  hits: SearchHit[];
  total: number;
}

export interface FacetBucket {
  count: number;
  key: string;
}

export type FacetField =
  | 'entityType.keyword'
  | 'serviceType'
  | 'service.displayName.keyword'
  | 'database.name.keyword'
  | 'databaseSchema.name.keyword'
  | 'owners.displayName.keyword'
  | 'domains.displayName.keyword'
  | 'tags.tagFQN'
  | 'tier.tagFQN'
  | 'certification.tagLabel.tagFQN';

export type SelectedFilters = Partial<Record<FacetField, string[]>>;

function termClause(field: string, value: string): Record<string, unknown> {
  return { term: { [field]: value } };
}

function buildQueryFilter(
  entityTypes: string[],
  filters: SelectedFilters,
  deleted = false
): Record<string, unknown> | undefined {
  const must: Record<string, unknown>[] = [];

  if (deleted) {
    must.push({ term: { deleted: true } });
  }

  if (entityTypes.length === 1) {
    must.push(termClause('entityType.keyword', entityTypes[0]));
  } else if (entityTypes.length > 1) {
    must.push({
      bool: {
        should: entityTypes.map((t) =>
          termClause('entityType.keyword', t)
        ),
      },
    });
  }

  for (const [field, values] of Object.entries(filters)) {
    if (!values || values.length === 0) continue;
    if (values.length === 1) {
      must.push(termClause(field, values[0]));
    } else {
      must.push({
        bool: { should: values.map((v) => termClause(field, v)) },
      });
    }
  }

  if (must.length === 0) return undefined;

  return { query: { bool: { must } } };
}

function bucketsFromAgg(
  raw: { buckets?: { doc_count: number; key: string }[] } | undefined
): FacetBucket[] {
  return (raw?.buckets ?? []).map((b) => ({ key: b.key, count: b.doc_count }));
}

export interface SortOption {
  field: string;
  key: string;
  label: string;
  order: 'asc' | 'desc';
}

export const SORT_OPTIONS: SortOption[] = [
  { key: 'popularity-desc', label: 'Popularity', field: 'totalVotes', order: 'desc' },
  { key: 'updated-desc', label: 'Last Updated', field: 'updatedAt', order: 'desc' },
  { key: 'name-asc', label: 'Name (A → Z)', field: 'name.keyword', order: 'asc' },
  { key: 'name-desc', label: 'Name (Z → A)', field: 'name.keyword', order: 'desc' },
];

export async function searchAssets({
  deleted = false,
  entityTypes,
  filters = {},
  from = 0,
  query = '*',
  size = 24,
  sortField = 'updatedAt',
  sortOrder = 'desc',
}: {
  deleted?: boolean;
  entityTypes: string[];
  filters?: SelectedFilters;
  from?: number;
  query?: string;
  size?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}): Promise<ExploreSearchResult> {
  const res = await searchQuery({
    index: 'all',
    from,
    size,
    query,
    queryFilter: buildQueryFilter(entityTypes, filters, deleted),
    sortField,
    sortOrder,
  });
  const ag = res.aggregations ?? {};

  return {
    hits: res.hits.hits,
    total: totalHits(res),
    aggregations: {
      'entityType.keyword': bucketsFromAgg(ag['sterms#entityType.keyword']),
      serviceType: bucketsFromAgg(ag['sterms#serviceType']),
      'service.displayName.keyword': bucketsFromAgg(
        ag['sterms#service.displayName.keyword']
      ),
      'owners.displayName.keyword': bucketsFromAgg(
        ag['sterms#owners.displayName.keyword']
      ),
      'domains.displayName.keyword': bucketsFromAgg(
        ag['sterms#domains.displayName.keyword']
      ),
      'tags.tagFQN': bucketsFromAgg(ag['sterms#tags.tagFQN']),
      'tier.tagFQN': bucketsFromAgg(ag['sterms#tier.tagFQN']),
      'certification.tagLabel.tagFQN': bucketsFromAgg(
        ag['sterms#certification.tagLabel.tagFQN']
      ),
    },
  };
}

export async function fetchEntityTypeCounts(): Promise<Record<string, number>> {
  const res = await searchQuery({ index: 'all', size: 0, query: '*' });
  const buckets = res.aggregations?.['sterms#entityType']?.buckets ?? [];
  const map: Record<string, number> = {};
  for (const b of buckets) map[b.key] = b.doc_count;

  return map;
}

/**
 * Aggregate by `field` within the given entityTypes + additional filters.
 * Used by tree to lazily load children (service types, service names, databases, schemas).
 */
export async function fetchAggregation({
  entityTypes,
  field,
  filters = {},
}: {
  entityTypes: string[];
  field: FacetField;
  filters?: SelectedFilters;
}): Promise<FacetBucket[]> {
  const res = await searchQuery({
    index: 'all',
    size: 0,
    query: '*',
    queryFilter: buildQueryFilter(entityTypes, filters, false),
  });
  const key = `sterms#${field}`;

  return bucketsFromAgg(res.aggregations?.[key]);
}
