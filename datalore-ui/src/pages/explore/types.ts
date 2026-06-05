import {
  Box,
  Building2,
  Compass,
  Database,
  GitBranch,
  HardDrive,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Network,
  Server,
  Sparkles,
} from 'lucide-react';
import { ComponentType } from 'react';

export interface RootCategory {
  description?: string;
  /** Entity-type filter when category root is clicked */
  entityTypes: string[];
  icon: ComponentType<{ className?: string }>;
  key: string;
  label: string;
  /** Special: when true, children are loaded from a custom resolver instead of serviceType aggregation */
  specialChildren?: 'governance';
  /** Used when expanding this category: which entity-types to scope service-type aggregation to */
  serviceQueryEntityTypes?: string[];
}

export const ALL_CATEGORY: RootCategory = {
  key: 'all',
  label: 'All Data Assets',
  icon: Compass,
  entityTypes: [],
};

export const ROOT_CATEGORIES: RootCategory[] = [
  {
    key: 'databases',
    label: 'Databases',
    icon: Database,
    entityTypes: ['table', 'storedProcedure', 'database', 'databaseSchema'],
    serviceQueryEntityTypes: ['table'],
  },
  {
    key: 'dashboards',
    label: 'Dashboards',
    icon: LayoutDashboard,
    entityTypes: ['dashboard', 'chart', 'dashboardDataModel'],
    serviceQueryEntityTypes: ['dashboard'],
  },
  {
    key: 'pipelines',
    label: 'Pipelines',
    icon: GitBranch,
    entityTypes: ['pipeline'],
  },
  {
    key: 'topics',
    label: 'Topics',
    icon: MessageSquare,
    entityTypes: ['topic'],
  },
  {
    key: 'mlmodels',
    label: 'ML Models',
    icon: Sparkles,
    entityTypes: ['mlmodel'],
  },
  {
    key: 'containers',
    label: 'Containers',
    icon: Box,
    entityTypes: ['container'],
  },
  {
    key: 'search-indexes',
    label: 'Search Indexes',
    icon: Server,
    entityTypes: ['searchIndex'],
  },
  {
    key: 'apis',
    label: 'APIs',
    icon: Network,
    entityTypes: ['apiEndpoint', 'apiCollection'],
  },
  {
    key: 'drives',
    label: 'Drives',
    icon: HardDrive,
    entityTypes: ['file', 'spreadsheet', 'worksheet', 'directory'],
  },
  {
    key: 'governance',
    label: 'Governance',
    icon: Landmark,
    entityTypes: ['glossaryTerm', 'tag', 'metric'],
    specialChildren: 'governance',
  },
  {
    key: 'domains',
    label: 'Domains',
    icon: Building2,
    entityTypes: ['domain', 'dataProduct'],
  },
];

export const GOVERNANCE_CHILDREN = [
  { key: 'glossaries', label: 'Glossaries', entityType: 'glossaryTerm' },
  { key: 'tags', label: 'Tags', entityType: 'tag' },
  { key: 'metrics', label: 'Metrics', entityType: 'metric' },
] as const;
