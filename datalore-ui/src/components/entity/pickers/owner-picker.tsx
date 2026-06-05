import { Check, Search, X } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  searchEntities,
  SearchHit,
  SearchSource,
} from '@/lib/api/search';
import { cn } from '@/lib/utils';
import { EntityRef } from '@/pages/entity/api';

type TabKey = 'teams' | 'users';

const TEAM_FILTER = {
  query: {
    bool: {
      must: [{ match: { teamType: 'Group' } }],
    },
  },
};

const USER_FILTER = {
  query: {
    bool: {
      must: [{ term: { isBot: 'false' } }],
    },
  },
};

interface Props {
  children: ReactNode;
  onSave: (owner: EntityRef | null) => Promise<void> | void;
  selected?: EntityRef;
  title?: string;
}

function hitToRef(hit: SearchHit<SearchSource>, type: 'user' | 'team'): EntityRef {
  const s = hit._source;

  return {
    displayName: s.displayName ?? s.name,
    fullyQualifiedName: s.fullyQualifiedName ?? s.name,
    id: s.id ?? hit._id,
    name: s.name ?? '',
    type,
  };
}

function initials(s: string): string {
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function OwnerList({
  loading,
  onPick,
  picked,
  results,
  type,
}: {
  loading: boolean;
  onPick: (ref: EntityRef) => void;
  picked?: EntityRef;
  results: SearchHit<SearchSource>[];
  type: 'user' | 'team';
}) {
  if (loading) {
    return <div className="text-muted-foreground p-3 text-xs">Loading…</div>;
  }
  if (results.length === 0) {
    return <div className="text-muted-foreground p-3 text-xs">No results.</div>;
  }

  return (
    <ScrollArea className="h-64">
      <ul className="flex flex-col gap-0.5 p-2" data-testid="selectable-list">
        {results.map((hit) => {
          const ref = hitToRef(hit, type);
          const isPicked = picked?.id === ref.id;
          const label = ref.displayName ?? ref.name;

          return (
            <li key={ref.id}>
              <button
                className={cn(
                  'flex w-full items-center gap-2 rounded-md p-2 text-left transition-colors',
                  isPicked ? 'bg-primary/10' : 'hover:bg-accent'
                )}
                onClick={() => onPick(ref)}
                type="button">
                <Avatar className="size-7">
                  <AvatarFallback className="text-[10px]">
                    {initials(label)}
                  </AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-foreground truncate text-sm">
                    {label}
                  </span>
                  {hit._source.email ? (
                    <span className="text-muted-foreground truncate text-[11px]">
                      {hit._source.email}
                    </span>
                  ) : null}
                </span>
                {isPicked ? <Check className="text-primary size-4" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </ScrollArea>
  );
}

export function OwnerPicker({
  children,
  onSave,
  selected,
  title = 'Owners',
}: Props) {
  const [open, setOpen] = useState(false);
  const initialTab: TabKey =
    selected?.type === 'team' ? 'teams' : 'users';
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [teamsQuery, setTeamsQuery] = useState('');
  const [usersQuery, setUsersQuery] = useState('');
  const [teams, setTeams] = useState<SearchHit<SearchSource>[]>([]);
  const [users, setUsers] = useState<SearchHit<SearchSource>[]>([]);
  const [teamsTotal, setTeamsTotal] = useState(0);
  const [usersTotal, setUsersTotal] = useState(0);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [working, setWorking] = useState(false);
  const [picked, setPicked] = useState<EntityRef | undefined>(selected);

  useEffect(() => {
    if (open) {
      setPicked(selected);
      setTab(selected?.type === 'team' ? 'teams' : 'users');
      setTeamsQuery('');
      setUsersQuery('');
    }
  }, [open, selected]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setLoadingTeams(true);
      try {
        const res = await searchEntities({
          filter: TEAM_FILTER,
          index: 'team',
          query: teamsQuery,
          size: 25,
          sortField: 'displayName.keyword',
          sortOrder: 'asc',
        });
        if (!cancelled) {
          setTeams(res.hits.hits);
          const total = res.hits.total;
          setTeamsTotal(typeof total === 'number' ? total : total?.value ?? 0);
        }
      } catch {
        if (!cancelled) setTeams([]);
      } finally {
        if (!cancelled) setLoadingTeams(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [open, teamsQuery]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setLoadingUsers(true);
      try {
        const res = await searchEntities({
          filter: USER_FILTER,
          index: 'user',
          query: usersQuery,
          size: 25,
          sortField: 'displayName.keyword',
          sortOrder: 'asc',
        });
        if (!cancelled) {
          setUsers(res.hits.hits);
          const total = res.hits.total;
          setUsersTotal(typeof total === 'number' ? total : total?.value ?? 0);
        }
      } catch {
        if (!cancelled) setUsers([]);
      } finally {
        if (!cancelled) setLoadingUsers(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [open, usersQuery]);

  const commit = async (ref: EntityRef | null) => {
    setWorking(true);
    try {
      await onSave(ref);
      setOpen(false);
    } catch {
      /* surfaced upstream */
    } finally {
      setWorking(false);
    }
  };

  const pickedChip = useMemo(() => {
    if (!picked) return null;

    return (
      <div className="flex items-center gap-2 border-b px-4 py-2">
        <span className="text-muted-foreground text-xs">Selected:</span>
        <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs">
          {picked.displayName ?? picked.name}
          <button
            className="hover:text-foreground"
            onClick={() => setPicked(undefined)}
            type="button">
            <X className="size-3" />
          </button>
        </span>
      </div>
    );
  }, [picked]);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md gap-0 p-0">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle className="text-base">{title}</DialogTitle>
        </DialogHeader>

        {pickedChip}

        <Tabs
          className="gap-0"
          data-testid="select-owner-tabs"
          onValueChange={(v) => setTab(v as TabKey)}
          value={tab}>
          <TabsList className="mx-4 mt-3">
            <TabsTrigger value="teams">
              Teams
              <span className="text-muted-foreground ml-1.5 text-[11px]">
                {teamsTotal}
              </span>
            </TabsTrigger>
            <TabsTrigger value="users">
              Users
              <span className="text-muted-foreground ml-1.5 text-[11px]">
                {usersTotal}
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent className="mt-2" value="teams">
            <div className="px-4">
              <div className="relative">
                <Search className="text-muted-foreground absolute left-2 top-2.5 size-3.5" />
                <Input
                  className="h-9 pl-7 text-sm"
                  data-testid="owner-select-teams-search-bar"
                  onChange={(e) => setTeamsQuery(e.target.value)}
                  placeholder="Search team…"
                  value={teamsQuery}
                />
              </div>
            </div>
            <OwnerList
              loading={loadingTeams}
              onPick={setPicked}
              picked={picked}
              results={teams}
              type="team"
            />
          </TabsContent>

          <TabsContent className="mt-2" value="users">
            <div className="px-4">
              <div className="relative">
                <Search className="text-muted-foreground absolute left-2 top-2.5 size-3.5" />
                <Input
                  className="h-9 pl-7 text-sm"
                  data-testid="owner-select-users-search-bar"
                  onChange={(e) => setUsersQuery(e.target.value)}
                  placeholder="Search user…"
                  value={usersQuery}
                />
              </div>
            </div>
            <OwnerList
              loading={loadingUsers}
              onPick={setPicked}
              picked={picked}
              results={users}
              type="user"
            />
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex flex-row items-center justify-between border-t px-3 py-2 sm:justify-between">
          <Button
            disabled={working || !selected}
            onClick={() => void commit(null)}
            size="sm"
            variant="ghost">
            Clear
          </Button>
          <div className="flex items-center gap-1">
            <Button
              disabled={working}
              onClick={() => setOpen(false)}
              size="sm"
              variant="ghost">
              Cancel
            </Button>
            <Button
              disabled={working || !picked}
              onClick={() => void commit(picked ?? null)}
              size="sm">
              {working ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
