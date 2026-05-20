import {
  Activity,
  Bell,
  ChevronRight,
  Command,
  Compass,
  GitBranch,
  Home,
  LineChart,
  LogOut,
  Network,
  Plus,
  Search,
  Settings,
  Sparkles,
  TestTube2,
  User,
} from 'lucide-react';
import { ComponentType } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '@/lib/auth/auth-context';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface NavItem {
  badge?: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  to: string;
}

const WORKSPACE_NAV: NavItem[] = [
  { icon: Home, label: 'Home', to: '/' },
  { icon: Compass, label: 'Explore', to: '/explore' },
  { icon: Network, label: 'Lineage', to: '/lineage' },
];

const OBSERVABILITY_NAV: NavItem[] = [
  { icon: TestTube2, label: 'Data Quality', to: '/quality' },
  { icon: LineChart, label: 'Insights', to: '/insights' },
];

const AGENTS_NAV: NavItem[] = [
  { badge: 'beta', icon: Sparkles, label: 'Agents', to: '/agents' },
];

const SECONDARY_NAV: NavItem[] = [
  { icon: Settings, label: 'Settings', to: '/settings' },
];

const ALL_NAV = [
  ...WORKSPACE_NAV,
  ...OBSERVABILITY_NAV,
  ...AGENTS_NAV,
  ...SECONDARY_NAV,
];

const NAV_PARENT: Record<string, string> = {
  '/': 'Workspace',
  '/agents': 'AI',
  '/explore': 'Workspace',
  '/insights': 'Observability',
  '/lineage': 'Workspace',
  '/quality': 'Observability',
  '/settings': 'Settings',
};

function NavSection({ items, title }: { items: NavItem[]; title?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      {title ? (
        <div className="text-muted-foreground px-2 pt-2 pb-1 text-[11px] font-medium tracking-wider uppercase">
          {title}
        </div>
      ) : null}
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            className={({ isActive }) =>
              cn(
                'group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                isActive
                  ? 'bg-accent text-foreground font-medium'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              )
            }
            end={item.to === '/'}
            key={item.to}
            to={item.to}>
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground group-hover:text-foreground'
                  )}
                />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge ? (
                  <Badge
                    className="h-4 px-1.5 text-[10px]"
                    variant="secondary">
                    {item.badge}
                  </Badge>
                ) : null}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );
}

function initialsFor(name: string): string {
  const parts = name
    .replace(/[._-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const current = ALL_NAV.find((n) => n.to === location.pathname);
  const label = current?.label ?? 'Datalore';
  const parent = NAV_PARENT[location.pathname] ?? 'Workspace';
  const initials = user ? initialsFor(user.name) : 'U';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <TooltipProvider>
      <div className="bg-background text-foreground flex min-h-screen">
        <aside className="bg-muted/30 flex w-60 shrink-0 flex-col border-r">
          <div className="flex h-14 items-center gap-2 border-b px-4">
            <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded">
              <Sparkles className="size-3.5" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold tracking-tight">
                Datalore
              </span>
              <span className="text-muted-foreground text-[10px]">
                acme · prod
              </span>
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3">
            <NavSection items={WORKSPACE_NAV} title="Workspace" />
            <NavSection items={OBSERVABILITY_NAV} title="Observability" />
            <NavSection items={AGENTS_NAV} title="AI" />

            <div className="mt-auto flex flex-col gap-1">
              <Separator className="my-2" />
              <NavSection items={SECONDARY_NAV} />
            </div>
          </nav>

          <div className="border-t p-3">
            <Button
              className="text-muted-foreground w-full justify-start gap-2"
              size="sm"
              variant="ghost">
              <Plus className="size-3.5" />
              Invite teammates
            </Button>
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="bg-background flex h-14 items-center gap-3 border-b px-6">
            <nav className="flex items-center gap-1.5 text-sm">
              <span className="text-muted-foreground">{parent}</span>
              <ChevronRight className="text-muted-foreground size-3.5" />
              <span className="font-medium">{label}</span>
            </nav>

            <div className="relative ml-6 w-80">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="h-9 pr-16 pl-9 text-sm"
                placeholder="Search across the platform…"
              />
              <kbd className="bg-muted text-muted-foreground pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] sm:flex">
                <Command className="size-3" />K
              </kbd>
            </div>

            <div className="ml-auto flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className="size-8" size="icon" variant="ghost">
                    <Bell className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Notifications</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className="size-8" size="icon" variant="ghost">
                    <Activity className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Activity</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className="size-8" size="icon" variant="ghost">
                    <GitBranch className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Recent lineage</TooltipContent>
              </Tooltip>

              <Separator className="mx-2 h-5!" orientation="vertical" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    className="size-8 rounded-full p-0"
                    size="icon"
                    variant="ghost">
                    <Avatar className="size-7">
                      <AvatarFallback className="bg-primary text-primary-foreground text-[11px]">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <span className="text-sm font-medium">
                        {user?.name ?? 'You'}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {user?.email ?? ''}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate('/settings')}>
                    <Settings /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleLogout} variant="destructive">
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="bg-background flex-1 overflow-auto px-8 py-8">
            <div className="mx-auto max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
