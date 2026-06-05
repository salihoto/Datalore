import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  Box,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  Code2,
  Columns3,
  Command,
  Compass,
  FileText,
  Folder,
  Gauge,
  Globe,
  HelpCircle,
  Home,
  Info,
  Landmark,
  LayoutDashboard,
  Library,
  LineChart,
  LogOut,
  Network,
  Plus,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  Tags,
  TestTube2,
  User,
  Workflow,
} from 'lucide-react';
import { ComponentType, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { ReleaseToast } from '@/components/system/release-toast';
import { useAuth } from '@/lib/auth/auth-context';
import {
  ALL_DOMAINS_VALUE,
  useDomain,
} from '@/lib/domain/domain-context';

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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type IconType = ComponentType<{ className?: string }>;

interface NavLinkItem {
  badge?: string;
  icon: IconType;
  isBeta?: boolean;
  key: string;
  kind: 'link';
  label: string;
  testId: string;
  to: string;
}

interface NavGroupItem {
  children: NavLinkItem[];
  icon: IconType;
  key: string;
  kind: 'group';
  label: string;
  testId: string;
}

type NavEntry = NavLinkItem | NavGroupItem;

const NAV: NavEntry[] = [
  {
    kind: 'link',
    key: 'home',
    label: 'Home',
    to: '/my-data',
    icon: Home,
    testId: 'app-bar-item-my-data',
  },
  {
    kind: 'link',
    key: 'explore',
    label: 'Explore',
    to: '/explore',
    icon: Compass,
    testId: 'app-bar-item-explore',
  },
  {
    kind: 'link',
    key: 'lineage',
    label: 'Lineage',
    to: '/lineage',
    icon: Network,
    testId: 'app-bar-item-lineage',
  },
  {
    kind: 'group',
    key: 'observability',
    label: 'Observability',
    icon: Activity,
    testId: 'observability',
    children: [
      {
        kind: 'link',
        key: 'data-quality',
        label: 'Data Quality',
        to: '/data-quality',
        icon: ShieldCheck,
        testId: 'app-bar-item-data-quality',
      },
      {
        kind: 'link',
        key: 'incident-manager',
        label: 'Incident Manager',
        to: '/incident-manager',
        icon: AlertTriangle,
        testId: 'app-bar-item-incident-manager',
      },
      {
        kind: 'link',
        key: 'observability-alerts',
        label: 'Alerts',
        to: '/observability/alerts',
        icon: Bell,
        testId: 'app-bar-item-observability-alert',
      },
      {
        kind: 'link',
        key: 'test-library',
        label: 'Test Library',
        to: '/test-library',
        icon: TestTube2,
        testId: 'app-bar-item-test-library',
      },
    ],
  },
  {
    kind: 'link',
    key: 'insights',
    label: 'Insights',
    to: '/data-insights',
    icon: LineChart,
    testId: 'app-bar-item-data-insight',
  },
  {
    kind: 'group',
    key: 'data-marketplace-section',
    label: 'Data Marketplace',
    icon: Store,
    testId: 'data-marketplace-section',
    children: [
      {
        kind: 'link',
        key: 'data-marketplace',
        label: 'Overview',
        to: '/data-marketplace',
        icon: LayoutDashboard,
        testId: 'app-bar-item-data-marketplace',
      },
      {
        kind: 'link',
        key: 'domain',
        label: 'Domains',
        to: '/domain',
        icon: Building2,
        testId: 'app-bar-item-domain',
      },
      {
        kind: 'link',
        key: 'data-product',
        label: 'Data Products',
        to: '/dataProduct',
        icon: Box,
        testId: 'app-bar-item-data-product',
      },
    ],
  },
  {
    kind: 'group',
    key: 'governance',
    label: 'Govern',
    icon: Landmark,
    testId: 'governance',
    children: [
      {
        kind: 'link',
        key: 'glossary',
        label: 'Glossary',
        to: '/glossary',
        icon: BookOpen,
        testId: 'app-bar-item-glossary',
      },
      {
        kind: 'link',
        key: 'ontology-explorer',
        label: 'Ontology Explorer',
        to: '/governance/ontology',
        icon: Share2,
        testId: 'app-bar-item-ontology-explorer',
      },
      {
        kind: 'link',
        key: 'tags',
        label: 'Classification',
        to: '/tags',
        icon: Tags,
        testId: 'app-bar-item-tags',
      },
      {
        kind: 'link',
        key: 'metrics',
        label: 'Metrics',
        to: '/metrics',
        icon: Gauge,
        testId: 'app-bar-item-metrics',
      },
      {
        kind: 'link',
        key: 'column-bulk-operations',
        label: 'Column Bulk Operations',
        to: '/column-bulk-operations',
        icon: Columns3,
        isBeta: true,
        testId: 'app-bar-item-column-bulk-operations',
      },
      {
        kind: 'link',
        key: 'workflows',
        label: 'Workflows',
        to: '/workflows',
        icon: Workflow,
        testId: 'app-bar-item-workflows',
      },
    ],
  },
  {
    kind: 'group',
    key: 'context-center',
    label: 'Context Center',
    icon: Library,
    testId: 'context-center',
    children: [
      {
        kind: 'link',
        key: 'context-center-dashboard',
        label: 'Dashboard',
        to: '/context-center/dashboard',
        icon: LayoutDashboard,
        testId: 'app-bar-item-dashboard',
      },
      {
        kind: 'link',
        key: 'context-center-articles',
        label: 'Articles',
        to: '/context-center/articles',
        icon: FileText,
        testId: 'app-bar-item-articles',
      },
      {
        kind: 'link',
        key: 'context-center-documents',
        label: 'Documents',
        to: '/context-center/documents',
        icon: Folder,
        testId: 'app-bar-item-documents',
      },
    ],
  },
];

const SETTINGS_ITEM: NavLinkItem = {
  kind: 'link',
  key: 'settings',
  label: 'Settings',
  to: '/settings',
  icon: Settings,
  testId: 'app-bar-item-settings',
};

function flattenLinks(entries: NavEntry[]): NavLinkItem[] {
  return entries.flatMap((e) => (e.kind === 'group' ? e.children : [e]));
}

const ALL_LINKS = [...flattenLinks(NAV), SETTINGS_ITEM];

function isChildActive(group: NavGroupItem, pathname: string): boolean {
  return group.children.some(
    (c) => pathname === c.to || pathname.startsWith(c.to + '/')
  );
}

const SIDEBAR_COLLAPSED_KEY = 'datalore.sidebarCollapsed';

const NAV_LINK_CLASS =
  'group/nav relative flex w-full items-center gap-2.5 rounded-lg text-sm font-medium transition-all duration-150 text-muted-foreground hover:bg-accent/60 hover:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary aria-[current=page]:shadow-[inset_0_0_0_1px_rgba(99,102,241,0.18)] [&_svg]:text-muted-foreground/80 aria-[current=page]:[&_svg]:text-primary group-hover/nav:[&_svg]:text-foreground';

const NAV_BUTTON_CLASS =
  'group/nav relative flex w-full items-center gap-2.5 rounded-lg text-sm font-medium transition-all duration-150 text-muted-foreground hover:bg-accent/60 hover:text-foreground';
const NAV_BUTTON_ACTIVE_CLASS =
  'bg-primary/10 text-primary shadow-[inset_0_0_0_1px_rgba(99,102,241,0.18)]';

function NavLeaf({
  collapsed,
  item,
}: {
  collapsed: boolean;
  item: NavLinkItem;
}) {
  const Icon = item.icon;
  const link = (
    <NavLink
      className={cn(
        NAV_LINK_CLASS,
        collapsed ? 'h-10 justify-center px-0' : 'h-9 px-2.5'
      )}
      data-testid={item.testId}
      end={item.to === '/my-data'}
      to={item.to}>
      <Icon
        className="size-[18px] shrink-0 transition-colors"
        strokeWidth={1.75}
      />
      {collapsed ? null : (
        <>
          <span className="flex-1 truncate text-left">{item.label}</span>
          {item.badge ? (
            <Badge
              className="bg-secondary text-secondary-foreground h-5 rounded-md px-1.5 text-[10px] font-medium"
              variant="secondary">
              {item.badge}
            </Badge>
          ) : null}
          {item.isBeta ? (
            <Badge
              className="bg-primary/15 text-primary h-5 rounded-md px-1.5 text-[10px] font-medium"
              variant="secondary">
              beta
            </Badge>
          ) : null}
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent className="text-xs" side="right" sideOffset={12}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}

function NavGroupRow({
  collapsed,
  group,
  onToggle,
  open,
  pathname,
}: {
  collapsed: boolean;
  group: NavGroupItem;
  onToggle: () => void;
  open: boolean;
  pathname: string;
}) {
  const Icon = group.icon;
  const childActive = isChildActive(group, pathname);

  if (collapsed) {
    return (
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button
                className={cn(
                  NAV_BUTTON_CLASS,
                  'h-10 justify-center px-0',
                  childActive && NAV_BUTTON_ACTIVE_CLASS
                )}
                data-testid={group.testId}
                type="button">
                <Icon
                  className={cn(
                    'size-[18px]',
                    childActive ? 'text-primary' : 'text-muted-foreground/80'
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="right" sideOffset={12}>
            {group.label}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="start" className="w-52" side="right">
          <DropdownMenuLabel className="text-xs font-medium">
            {group.label}
          </DropdownMenuLabel>
          {group.children.map((c) => (
            <DropdownMenuItem asChild key={c.key}>
              <NavLink className="cursor-pointer" to={c.to}>
                <c.icon className="size-3.5" strokeWidth={1.75} />
                {c.label}
              </NavLink>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="flex flex-col">
      <button
        className={cn(NAV_BUTTON_CLASS, 'h-9 px-2.5')}
        data-testid={group.testId}
        onClick={onToggle}
        type="button">
        <Icon
          className={cn(
            'size-[18px] shrink-0',
            childActive ? 'text-primary' : 'text-muted-foreground/80'
          )}
          strokeWidth={1.75}
        />
        <span className="flex-1 truncate text-left">{group.label}</span>
        {childActive ? (
          <span className="bg-primary mr-1 size-1.5 rounded-full" />
        ) : null}
        <ChevronRight
          className={cn(
            'text-muted-foreground size-3.5 shrink-0 transition-transform duration-200',
            open && 'rotate-90'
          )}
        />
      </button>
      <div
        className={cn(
          'grid overflow-hidden transition-all duration-200 ease-out',
          open ? 'mt-0.5 grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}>
        <div className="min-h-0">
          <div className="ml-[18px] flex flex-col gap-0.5 border-l border-border/60 pl-2.5">
            {group.children.map((child) => (
              <NavLeaf collapsed={false} item={child} key={child.key} />
            ))}
          </div>
        </div>
      </div>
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

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeCollapsed(v: boolean) {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, v ? '1' : '0');
  } catch {
    /* ignore */
  }
}

function WorkspaceSwitcher({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className="from-primary to-primary/80 mx-auto flex size-9 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm transition-transform hover:scale-105"
            type="button">
            <Sparkles className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={12}>
          Datalore · acme · prod
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="group/ws hover:bg-accent/60 flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors"
          type="button">
          <div className="from-primary to-primary/80 flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm">
            <Sparkles className="size-4" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col text-left leading-tight">
            <span className="truncate text-sm font-semibold tracking-tight">
              Datalore
            </span>
            <span className="text-muted-foreground truncate text-[11px]">
              acme · prod
            </span>
          </div>
          <ChevronDown className="text-muted-foreground size-3.5 transition-transform group-data-[state=open]/ws:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
          Workspaces
        </DropdownMenuLabel>
        <DropdownMenuItem className="gap-2.5">
          <div className="from-primary to-primary/80 flex size-7 items-center justify-center rounded-md bg-gradient-to-br text-white">
            <Sparkles className="size-3.5" />
          </div>
          <div className="flex flex-1 flex-col leading-tight">
            <span className="text-sm font-medium">Datalore</span>
            <span className="text-muted-foreground text-xs">acme · prod</span>
          </div>
          <Check className="text-primary size-4" />
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-xs">
          <Plus className="size-3.5" />
          Add workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DomainSelector() {
  const { activeDomain, domains, loading, setActiveDomain } = useDomain();
  const active = domains.find((d) => d.id === activeDomain);
  const label =
    activeDomain === ALL_DOMAINS_VALUE
      ? 'All Domains'
      : (active?.displayName ?? active?.name ?? 'Domain');
  const isAll = activeDomain === ALL_DOMAINS_VALUE;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn(
            'h-9 max-w-44 gap-1.5 rounded-lg border-dashed px-3 text-sm font-medium',
            !isAll && 'border-primary/50 text-primary bg-primary/5 border-solid'
          )}
          data-testid="domain-dropdown"
          variant="outline">
          <Globe className="size-3.5 shrink-0" />
          <span className="truncate">{label}</span>
          <ChevronDown className="size-3 shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
          Active Domain
        </DropdownMenuLabel>
        <DropdownMenuItem
          data-testid="domain-option-all"
          onSelect={() => setActiveDomain(ALL_DOMAINS_VALUE)}>
          <Check
            className={cn(
              'size-3.5',
              activeDomain === ALL_DOMAINS_VALUE ? 'opacity-100' : 'opacity-0'
            )}
          />
          All Domains
        </DropdownMenuItem>
        {loading ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>Loading…</DropdownMenuItem>
          </>
        ) : domains.length === 0 ? null : (
          <>
            <DropdownMenuSeparator />
            {domains.map((d) => (
              <DropdownMenuItem
                data-testid={`domain-option-${d.name}`}
                key={d.id}
                onSelect={() => setActiveDomain(d.id)}>
                <Check
                  className={cn(
                    'size-3.5',
                    activeDomain === d.id ? 'opacity-100' : 'opacity-0'
                  )}
                />
                {d.displayName ?? d.name}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LanguageSelector() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className="text-muted-foreground hover:text-foreground h-8 gap-1 px-2 text-[11px] font-semibold uppercase tracking-wide"
          data-testid="language-selector-button"
          variant="ghost">
          EN
          <ChevronDown className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        <DropdownMenuItem disabled>
          <Check className="size-3.5" /> English
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function HelpMenu() {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              className="text-muted-foreground hover:text-foreground size-9 rounded-lg"
              data-testid="help-icon"
              size="icon"
              variant="ghost">
              <HelpCircle className="size-[18px]" strokeWidth={1.75} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Need Help</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <a href="https://docs.open-metadata.org/" rel="noreferrer" target="_blank">
            <BookOpen className="size-3.5" /> Documentation
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href="https://docs.open-metadata.org/swagger.html"
            rel="noreferrer"
            target="_blank">
            <Code2 className="size-3.5" /> API
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Info className="size-3.5" /> Version
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const initials = user ? initialsFor(user.name) : 'U';

  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);
  const [hasNotifications] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const e of NAV) {
      if (e.kind === 'group') {
        init[e.key] = isChildActive(e, location.pathname);
      }
    }

    return init;
  });

  const toggleSidebar = () => {
    setCollapsed((v) => {
      writeCollapsed(!v);

      return !v;
    });
  };

  const current = ALL_LINKS.find(
    (n) =>
      location.pathname === n.to || location.pathname.startsWith(n.to + '/')
  );
  const pageTitle = current?.label ?? 'Datalore';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="bg-muted/30 text-foreground flex min-h-screen">
        <aside
          className={cn(
            'bg-background relative flex shrink-0 flex-col transition-all duration-300 ease-out',
            collapsed ? 'w-[68px]' : 'w-64 border-r'
          )}>
          <div
            className={cn(
              'flex h-16 items-center border-b',
              collapsed ? 'justify-center px-2' : 'px-3'
            )}>
            <WorkspaceSwitcher collapsed={collapsed} />
          </div>

          <nav
            className={cn(
              'flex flex-1 flex-col gap-0.5 overflow-y-auto py-3',
              collapsed ? 'px-2.5' : 'px-2.5'
            )}>
            {NAV.map((entry) =>
              entry.kind === 'link' ? (
                <NavLeaf collapsed={collapsed} item={entry} key={entry.key} />
              ) : (
                <NavGroupRow
                  collapsed={collapsed}
                  group={entry}
                  key={entry.key}
                  onToggle={() =>
                    setOpenGroups((s) => ({ ...s, [entry.key]: !s[entry.key] }))
                  }
                  open={Boolean(openGroups[entry.key])}
                  pathname={location.pathname}
                />
              )
            )}
          </nav>

          <div
            className={cn(
              'flex flex-col gap-0.5 border-t py-3',
              collapsed ? 'px-2.5' : 'px-2.5'
            )}>
            <NavLeaf collapsed={collapsed} item={SETTINGS_ITEM} />
          </div>

        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="bg-background/80 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-6 backdrop-blur-md">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  className="text-muted-foreground hover:text-foreground -ml-2 size-8 rounded-lg"
                  data-testid="sidebar-toggle"
                  onClick={toggleSidebar}
                  size="icon"
                  variant="ghost">
                  <ChevronsLeft
                    className={cn(
                      'size-4 transition-transform duration-300',
                      collapsed && 'rotate-180'
                    )}
                    strokeWidth={2}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              </TooltipContent>
            </Tooltip>
            <h1 className="text-foreground text-base font-semibold tracking-tight">
              {pageTitle}
            </h1>

            <div className="bg-border/60 mx-1 h-5 w-px" />

            <div className="relative max-w-md flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="bg-muted/40 focus-visible:bg-background h-9 rounded-lg border-transparent pr-16 pl-9 text-sm shadow-none transition-colors"
                placeholder="Search assets, dashboards, pipelines…"
              />
              <kbd className="bg-background text-muted-foreground border-border/80 pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] sm:flex">
                <Command className="size-3" />K
              </kbd>
            </div>

            <DomainSelector />

            <div className="ml-auto flex items-center gap-1">
              <Button
                className="h-9 gap-1.5 rounded-lg px-3 text-sm font-medium"
                size="sm">
                <Plus className="size-3.5" strokeWidth={2.5} />
                Create
              </Button>

              <div className="bg-border/60 mx-1 h-5 w-px" />

              <LanguageSelector />

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    className="text-muted-foreground hover:text-foreground relative size-9 rounded-lg"
                    data-testid="task-notifications"
                    size="icon"
                    variant="ghost">
                    <Bell className="size-[18px]" strokeWidth={1.75} />
                    {hasNotifications ? (
                      <span className="ring-background bg-destructive absolute top-1.5 right-1.5 size-2 rounded-full ring-2" />
                    ) : null}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Notifications</TooltipContent>
              </Tooltip>

              <HelpMenu />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    className="ml-1 size-9 rounded-full p-0"
                    size="icon"
                    variant="ghost">
                    <Avatar className="ring-border size-8 ring-1">
                      <AvatarFallback className="from-primary to-primary/80 bg-gradient-to-br text-[11px] font-semibold text-white">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-9">
                        <AvatarFallback className="from-primary to-primary/80 bg-gradient-to-br text-xs font-semibold text-white">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col leading-tight">
                        <span className="text-sm font-medium">
                          {user?.name ?? 'You'}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {user?.email ?? ''}
                        </span>
                      </div>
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
                  <DropdownMenuItem
                    onSelect={handleLogout}
                    variant="destructive">
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="bg-muted/30 flex-1 overflow-auto">
            <div className="px-8 py-8">
              <Outlet />
            </div>
          </main>
        </div>

        <ReleaseToast />
      </div>
    </TooltipProvider>
  );
}
