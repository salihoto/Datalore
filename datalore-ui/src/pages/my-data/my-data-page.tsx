import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth/auth-context';
import { getLoggedInUser } from '@/pages/my-data/api';

import { ActivityFeedWidget } from './widgets/activity-feed-widget';
import { DataAssetsWidget } from './widgets/data-assets-widget';
import { FollowingWidget } from './widgets/following-widget';
import { KnowledgeCenterWidget } from './widgets/knowledge-center-widget';
import { KpiWidget } from './widgets/kpi-widget';
import { MyDataWidget } from './widgets/my-data-widget';
import { TotalAssetsWidget } from './widgets/total-assets-widget';

export function MyDataPage() {
  const { user } = useAuth();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const me = await getLoggedInUser();
        if (!cancelled) setUserId(me.id);
      } catch {
        if (!cancelled) setUserId(null);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const greeting = user?.name ? `Welcome back, ${user.name}` : 'Welcome back';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{greeting}</h1>
        <p className="text-muted-foreground text-sm">
          Here&apos;s what&apos;s happening across your data platform.
        </p>
      </header>

      <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ActivityFeedWidget userId={userId} />
        <DataAssetsWidget />
        <KnowledgeCenterWidget />

        <MyDataWidget userId={userId} />
        <KpiWidget />
        <TotalAssetsWidget />

        <FollowingWidget userId={userId} />
      </div>
    </div>
  );
}
