import { api } from '@/lib/api/client';

export interface EntityRef {
  displayName?: string;
  fullyQualifiedName?: string;
  id: string;
  name: string;
  type?: string;
}

export interface LoggedInUser {
  email: string;
  fullyQualifiedName?: string;
  id: string;
  isAdmin?: boolean;
  name: string;
  displayName?: string;
}

export interface FeedPost {
  from: string;
  message: string;
  postTs: number;
}

export interface FeedThread {
  about: string;
  createdBy: string;
  entityRef?: EntityRef;
  id: string;
  message: string;
  posts?: FeedPost[];
  threadTs: number;
  type?: string;
  updatedAt?: number;
}

export interface FeedResponse {
  data: FeedThread[];
  paging?: { total?: number; after?: string };
}

interface SearchHitSource {
  description?: string;
  displayName?: string;
  entityType?: string;
  fullyQualifiedName?: string;
  id?: string;
  name?: string;
  owners?: EntityRef[];
  serviceType?: string;
  tags?: { tagFQN: string }[];
  updatedAt?: number;
}

export interface SearchHit {
  _id: string;
  _index: string;
  _source: SearchHitSource;
}

interface SearchBucket {
  doc_count: number;
  key: string;
}

interface SearchAggregations {
  [key: string]: { buckets?: SearchBucket[] };
}

export interface ServiceBucket {
  key: string;
  count: number;
}

export async function fetchServiceTypeCounts(): Promise<ServiceBucket[]> {
  const res = await searchQuery({ index: 'all', size: 0, query: '*' });
  const buckets = res.aggregations?.['sterms#serviceType']?.buckets ?? [];
  const byKey = new Map<string, ServiceBucket>();
  for (const b of buckets) {
    const normalized = b.key.toLowerCase().replace(/[_-]/g, '');
    const existing = byKey.get(normalized);
    if (existing) {
      existing.count += b.doc_count;
    } else {
      byKey.set(normalized, { key: normalized, count: b.doc_count });
    }
  }

  return Array.from(byKey.values());
}

export interface SearchResponse {
  aggregations?: SearchAggregations;
  hits: {
    hits: SearchHit[];
    total: { relation: string; value: number } | number;
  };
}

export interface KpiResult {
  description?: string;
  fullyQualifiedName?: string;
  id: string;
  metricType?: string;
  name: string;
  displayName?: string;
  targetValue?: number;
  startDate?: number;
  endDate?: number;
}

export interface KpiResponse {
  data: KpiResult[];
  paging?: { total?: number };
}

export function getLoggedInUser(): Promise<LoggedInUser> {
  return api<LoggedInUser>(
    '/api/v1/users/loggedInUser?fields=teams,roles,personas'
  );
}

interface SearchParams {
  from?: number;
  index?: string;
  query?: string;
  queryFilter?: Record<string, unknown>;
  size?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

export function searchQuery(params: SearchParams): Promise<SearchResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set('q', params.query ?? '*');
  searchParams.set('from', String(params.from ?? 0));
  searchParams.set('size', String(params.size ?? 10));
  searchParams.set('index', params.index ?? 'all');
  if (params.sortField) {
    searchParams.set('sort_field', params.sortField);
    searchParams.set('sort_order', params.sortOrder ?? 'desc');
  }
  if (params.queryFilter) {
    searchParams.set('query_filter', JSON.stringify(params.queryFilter));
  }

  return api<SearchResponse>(`/api/v1/search/query?${searchParams.toString()}`);
}

export function ownedByQuery(userId: string): Record<string, unknown> {
  return {
    query: {
      bool: {
        should: [{ term: { 'owners.id': userId } }],
      },
    },
  };
}

export function followedByQuery(userId: string): Record<string, unknown> {
  return {
    query: {
      bool: {
        should: [{ term: { 'followers': userId } }],
      },
    },
  };
}

export function fetchFeeds(params: {
  filterType?: 'OWNER' | 'FOLLOWS' | 'MENTIONS';
  limit?: number;
  type?: 'Conversation' | 'Task' | 'Announcement';
  userId?: string;
}): Promise<FeedResponse> {
  const sp = new URLSearchParams();
  sp.set('limit', String(params.limit ?? 8));
  if (params.type) sp.set('type', params.type);
  if (params.filterType) sp.set('filterType', params.filterType);
  if (params.userId) sp.set('userId', params.userId);

  return api<FeedResponse>(`/api/v1/feed?${sp.toString()}`);
}

export function listKpis(): Promise<KpiResponse> {
  return api<KpiResponse>('/api/v1/kpi?fields=dataInsightChart&limit=20');
}

export function totalHits(res: SearchResponse): number {
  const total = res.hits.total;

  return typeof total === 'number' ? total : (total?.value ?? 0);
}
