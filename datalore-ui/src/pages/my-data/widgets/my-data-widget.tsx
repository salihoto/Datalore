import { Folder, FolderOpen } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth/auth-context';
import { ownedByQuery, SearchHit, searchQuery } from '@/pages/my-data/api';

import { AssetList } from './asset-list';
import {
  SortOption,
  WidgetCard,
  WidgetEmptyState,
  WidgetSkeleton,
} from './widget-card';

type SortKey = 'latest' | 'a-to-z' | 'z-to-a';

const SORT_OPTIONS: SortOption[] = [
  { key: 'latest', label: 'Latest' },
  { key: 'a-to-z', label: 'A to Z' },
  { key: 'z-to-a', label: 'Z to A' },
];

function sortParams(key: SortKey): {
  sortField: string;
  sortOrder: 'asc' | 'desc';
} {
  switch (key) {
    case 'a-to-z':
      return { sortField: 'name.keyword', sortOrder: 'asc' };
    case 'z-to-a':
      return { sortField: 'name.keyword', sortOrder: 'desc' };
    case 'latest':
    default:
      return { sortField: 'updatedAt', sortOrder: 'desc' };
  }
}

export function MyDataWidget({ userId }: { userId: string | null }) {
  const { user } = useAuth();
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<SortKey>('latest');

  useEffect(() => {
    if (!userId) {
      setLoading(false);

      return;
    }
    let cancelled = false;
    async function load(id: string) {
      setLoading(true);
      try {
        const res = await searchQuery({
          index: 'all',
          size: 8,
          queryFilter: ownedByQuery(id),
          ...sortParams(sort),
        });
        if (cancelled) return;
        setHits(res.hits.hits);
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load(userId);

    return () => {
      cancelled = true;
    };
  }, [userId, sort]);

  const moreLink = user?.name ? `/users/${user.name}` : undefined;

  return (
    <WidgetCard
      icon={Folder}
      moreLink={moreLink}
      onSortChange={(k) => setSort(k as SortKey)}
      selectedSort={sort}
      sortOptions={SORT_OPTIONS}
      testId="my-data-widget"
      title="My Data"
      titleLink={moreLink}>
      {loading ? (
        <WidgetSkeleton rows={4} />
      ) : hits.length === 0 ? (
        <WidgetEmptyState
          body="Assets you own will appear here. Claim ownership from any asset's details page."
          cta={{ label: 'Explore Assets', to: '/explore' }}
          icon={FolderOpen}
          title="You don't own any data assets"
        />
      ) : (
        <AssetList hits={hits} />
      )}
    </WidgetCard>
  );
}
