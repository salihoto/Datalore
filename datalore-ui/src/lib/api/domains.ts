import { api } from '@/lib/api/client';

export interface Domain {
  description?: string;
  displayName?: string;
  fullyQualifiedName?: string;
  id: string;
  name: string;
  parent?: { fullyQualifiedName?: string; id: string; name: string };
}

export interface DomainsResponse {
  data: Domain[];
  paging?: { total?: number };
}

export interface DomainNode {
  children?: DomainNode[];
  childrenCount?: number;
  description?: string;
  displayName?: string;
  domainType?: string;
  fullyQualifiedName: string;
  id: string;
  name: string;
  parent?: { fullyQualifiedName?: string; id: string; name: string };
}

export interface DomainHierarchyResponse {
  data: DomainNode[];
}

export function listDomains(): Promise<DomainsResponse> {
  return api<DomainsResponse>('/api/v1/domains?fields=parent&limit=50');
}

export function fetchDomainHierarchy(
  limit = 50
): Promise<DomainHierarchyResponse> {
  const sp = new URLSearchParams();
  sp.set('limit', String(limit));
  sp.set('offset', '0');
  sp.set('fields', 'parent,childrenCount');

  return api<DomainHierarchyResponse>(`/api/v1/domains/hierarchy?${sp.toString()}`);
}
