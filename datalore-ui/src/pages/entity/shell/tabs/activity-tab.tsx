import { CheckCircle2, MessageSquare } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api/client';
import { cn } from '@/lib/utils';

interface Post {
  from: string;
  message: string;
  postTs: number;
}

interface Thread {
  about: string;
  createdBy: string;
  id: string;
  message: string;
  posts?: Post[];
  task?: { status?: string };
  threadTs: number;
  type?: string;
}

interface FeedResponse {
  data: Thread[];
  paging?: { total?: number };
}

function entityLink(entityType: string, fqn: string): string {
  return `<#E::${entityType}::${fqn}>`;
}

function relativeTime(ms?: number): string {
  if (!ms) return '';
  const delta = Date.now() - ms;
  if (delta < 60_000) return 'just now';
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)}m ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)}h ago`;

  return `${Math.floor(delta / 86_400_000)}d ago`;
}

function cleanMessage(msg: string): string {
  return msg.replace(/<#E::([^>]+)>/g, '').replace(/[*`#]/g, '');
}

export function ActivityTab({
  entityFqn,
  entityType,
}: {
  entityFqn: string;
  entityType: string;
}) {
  const [tab, setTab] = useState<'conversations' | 'tasks'>('conversations');
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);

  const elink = useMemo(
    () => entityLink(entityType, entityFqn),
    [entityType, entityFqn]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        sp.set('entityLink', elink);
        sp.set('type', tab === 'tasks' ? 'Task' : 'Conversation');
        sp.set('limit', '50');
        const res = await api<FeedResponse>(
          `/api/v1/feed?${sp.toString()}`
        );
        if (!cancelled) setThreads(res.data ?? []);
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
  }, [elink, tab]);

  return (
    <div className="flex flex-col gap-4">
      <div className="border-b">
        <nav className="-mb-px flex gap-1">
          <button
            className={cn(
              'border-b-2 px-3 py-2.5 text-sm transition-colors',
              tab === 'conversations'
                ? 'border-primary text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
            onClick={() => setTab('conversations')}
            type="button">
            Conversations
          </button>
          <button
            className={cn(
              'border-b-2 px-3 py-2.5 text-sm transition-colors',
              tab === 'tasks'
                ? 'border-primary text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
            onClick={() => setTab('tasks')}
            type="button">
            Tasks
          </button>
        </nav>
      </div>

      {loading ? (
        <ul className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <li
              className="bg-muted/50 h-16 animate-pulse rounded-xl"
              key={i}
            />
          ))}
        </ul>
      ) : threads.length === 0 ? (
        <div className="bg-card text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-xl border px-6 py-12 text-center">
          <div className="bg-muted flex size-10 items-center justify-center rounded-full">
            {tab === 'conversations' ? (
              <MessageSquare className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </div>
          <p className="text-sm font-medium">
            {tab === 'conversations'
              ? 'No conversations yet'
              : 'No tasks yet'}
          </p>
          <p className="max-w-xs text-xs">
            Activity for this entity will appear here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {threads.map((t) => {
            const author = t.createdBy ?? 'someone';
            const initials = author.slice(0, 2).toUpperCase();

            return (
              <li
                className="bg-card flex items-start gap-3 rounded-xl border px-4 py-3"
                key={t.id}>
                <Avatar className="size-8 shrink-0">
                  <AvatarFallback className="text-[11px] font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold">{author}</span>
                    <span className="text-muted-foreground text-[11px]">
                      {relativeTime(t.threadTs)}
                    </span>
                    {tab === 'tasks' && t.task?.status ? (
                      <Badge className="text-[10px]" variant="outline">
                        {t.task.status}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-foreground text-sm">
                    {cleanMessage(t.message)}
                  </p>
                  {t.posts?.length ? (
                    <p className="text-muted-foreground mt-1 text-xs">
                      {t.posts.length}{' '}
                      {t.posts.length === 1 ? 'reply' : 'replies'}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
