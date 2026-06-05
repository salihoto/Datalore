import { api } from '@/lib/api/client';

export type SearchIndex =
  | 'all'
  | 'apiCollection'
  | 'apiEndpoint'
  | 'chart'
  | 'container'
  | 'dashboard'
  | 'database'
  | 'databaseSchema'
  | 'dataProduct'
  | 'directory'
  | 'domain'
  | 'file'
  | 'glossaryTerm'
  | 'metric'
  | 'mlmodel'
  | 'pipeline'
  | 'searchIndex'
  | 'spreadsheet'
  | 'storedProcedure'
  | 'table'
  | 'tag'
  | 'team'
  | 'topic'
  | 'user'
  | 'worksheet';

export interface SearchHit<T = SearchSource> {
  _id: string;
  _index?: string;
  _source: T;
}

export interface SearchSource {
  classification?: { fullyQualifiedName?: string; name?: string };
  description?: string;
  displayName?: string;
  domain?: { fullyQualifiedName?: string };
  domains?: Array<{ fullyQualifiedName?: string }>;
  email?: string;
  entityType?: string;
  fullyQualifiedName?: string;
  id?: string;
  isAdmin?: boolean;
  isBot?: boolean;
  name?: string;
  serviceType?: string;
  teamType?: string;
}

export interface SearchResponse<T = SearchSource> {
  hits: {
    hits: SearchHit<T>[];
    total: { relation?: string; value: number } | number;
  };
}

export interface SearchOpts {
  filter?: object;
  from?: number;
  index: SearchIndex | SearchIndex[];
  query?: string;
  size?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

export async function searchCount(opts: SearchOpts): Promise<number> {
  const res = await searchEntities<SearchSource>({ ...opts, size: 0 });
  const total = res.hits.total;

  return typeof total === 'number' ? total : total?.value ?? 0;
}

export function searchEntities<T = SearchSource>(
  opts: SearchOpts
): Promise<SearchResponse<T>> {
  const sp = new URLSearchParams();
  const q = opts.query?.trim();
  sp.set('q', q ? `*${q}*` : '*');
  sp.set('from', String(opts.from ?? 0));
  sp.set('size', String(opts.size ?? 25));
  sp.set(
    'index',
    Array.isArray(opts.index) ? opts.index.join(',') : opts.index
  );
  if (opts.sortField) sp.set('sort_field', opts.sortField);
  if (opts.sortOrder) sp.set('sort_order', opts.sortOrder);
  if (opts.filter) sp.set('query_filter', JSON.stringify(opts.filter));

  return api<SearchResponse<T>>(`/api/v1/search/query?${sp.toString()}`);
}
