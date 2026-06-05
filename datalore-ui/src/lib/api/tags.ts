import { api } from '@/lib/api/client';

export interface TagItem {
  description?: string;
  disabled?: boolean;
  displayName?: string;
  fullyQualifiedName: string;
  id: string;
  name: string;
}

export interface TagListResponse {
  data: TagItem[];
}

export function listTagsByClassification(
  classification: string,
  includeDisabled = false
): Promise<TagListResponse> {
  const sp = new URLSearchParams();
  sp.set('parent', classification);
  if (!includeDisabled) sp.set('disabled', 'false');
  sp.set('limit', '50');

  return api<TagListResponse>(`/api/v1/tags?${sp.toString()}`);
}
