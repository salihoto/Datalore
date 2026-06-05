import { Activity } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/lib/auth/auth-context';
import { fetchFeeds, FeedThread } from '@/pages/my-data/api';

import { MessageSquare } from 'lucide-react';

import {
  SortOption,
  WidgetCard,
  WidgetEmptyState,
  WidgetSkeleton,
} from './widget-card';

type FeedFilter = 'ALL' | 'OWNER' | 'FOLLOWS';

const FILTER_OPTIONS: SortOption[] = [
  { key: 'ALL', label: 'All Activity' },
  { key: 'OWNER', label: 'My Data' },
  { key: 'FOLLOWS', label: 'Following' },
];

function shortFqn(about: string): string {
  const match = about.match(/<#E::([^:]+)::([^>]+)>/);
  if (!match) return about;
  const fqn = match[2];

  return fqn.split('.').slice(-1)[0] ?? fqn;
}

function relativeTime(ms?: number): string {
  if (!ms) return '';
  const delta = Date.now() - ms;
  if (delta < 60_000) return 'just now';
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)}m`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)}h`;

  return `${Math.floor(delta / 86_400_000)}d`;
}

export function ActivityFeedWidget({ userId }: { userId: string | null }) {
  const { user } = useAuth();
  const [filter, setFilter] = useState<FeedFilter>('ALL');
  const [threads, setThreads] = useState<FeedThread[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchFeeds({
          type: 'Conversation',
          limit: 6,
          filterType: filter === 'ALL' ? undefined : filter,
          userId: filter === 'ALL' ? undefined : (userId ?? undefined),
        });
        if (cancelled) return;
        setThreads(res.data ?? []);
      } catch {
        if (!cancelled) setThreads([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [filter, userId]);

  const moreLink = user?.name
    ? `/users/${user.name}/activity_feed`
    : undefined;

  return (
    <WidgetCard
      icon={Activity}
      moreLink={moreLink}
      onSortChange={(k) => setFilter(k as FeedFilter)}
      selectedSort={filter}
      sortOptions={FILTER_OPTIONS}
      testId="activity-feed-widget"
      title="Activity Feed"
      titleLink={moreLink}>
      {loading ? (
        <WidgetSkeleton rows={4} />
      ) : threads.length === 0 ? (
        <WidgetEmptyState
          body="Start collaborating or follow assets to see more updates."
          cta={{ label: 'Explore Assets', to: '/explore' }}
          icon={MessageSquare}
          title="No Recent Activity"
        />
      ) : (
        <ul className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {threads.map((t) => {
            const author = t.createdBy ?? 'someone';
            const target = shortFqn(t.about);

            return (
              <li className="flex items-start gap-3" key={t.id}>
                <Avatar className="size-7">
                  <AvatarFallback className="text-[10px]">
                    {author.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="text-sm leading-snug">
                    <span className="font-medium">{author}</span>
                    <span className="text-muted-foreground"> on </span>
                    <span className="font-medium">{target}</span>
                  </div>
                  {t.message ? (
                    <div className="text-muted-foreground truncate text-xs">
                      {t.message.replace(/[#@<>:]/g, '').slice(0, 90)}
                    </div>
                  ) : null}
                  <div className="text-muted-foreground text-[11px]">
                    {relativeTime(t.threadTs ?? t.updatedAt)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
