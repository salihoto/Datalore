import {
  Archive,
  BarChart3,
  Box,
  Brain,
  Database,
  File,
  FileCode,
  FileSpreadsheet,
  Folder,
  Globe,
  Layers,
  type LucideIcon,
  Package,
  Plug,
  Radio,
  Search,
  Sheet,
  Table,
  Tag,
  Workflow,
} from 'lucide-react';

export const ENTITY_ICON: Record<string, LucideIcon> = {
  apiCollection: Layers,
  apiEndpoint: Plug,
  chart: BarChart3,
  container: Archive,
  dashboard: BarChart3,
  dashboardDataModel: BarChart3,
  database: Database,
  databaseSchema: Database,
  dataProduct: Package,
  directory: Folder,
  domain: Globe,
  file: File,
  glossaryTerm: Tag,
  metric: BarChart3,
  mlmodel: Brain,
  pipeline: Workflow,
  searchIndex: Search,
  spreadsheet: FileSpreadsheet,
  storedProcedure: FileCode,
  table: Table,
  tag: Tag,
  topic: Radio,
  worksheet: Sheet,
};

export function getEntityTypeIcon(entityType?: string): LucideIcon {
  if (!entityType) return Box;

  return ENTITY_ICON[entityType] ?? Box;
}

/**
 * The default UI route prefix for an entity type. Used to build links from search hits.
 */
export const ENTITY_ROUTE: Record<string, string> = {
  apiCollection: '/apiCollection',
  apiEndpoint: '/apiEndpoint',
  chart: '/chart',
  container: '/container',
  dashboard: '/dashboard',
  database: '/database',
  databaseSchema: '/databaseSchema',
  dataProduct: '/dataProduct',
  directory: '/directory',
  domain: '/domain',
  file: '/file',
  glossaryTerm: '/glossaryTerm',
  metric: '/metric',
  mlmodel: '/mlmodel',
  pipeline: '/pipeline',
  searchIndex: '/searchIndex',
  spreadsheet: '/spreadsheet',
  storedProcedure: '/storedProcedure',
  table: '/table',
  tag: '/tag',
  topic: '/topic',
  worksheet: '/worksheet',
};

export function getEntityRoute(entityType?: string): string | null {
  if (!entityType) return null;

  return ENTITY_ROUTE[entityType] ?? null;
}

export function getEntityTypeLabel(entityType?: string): string {
  if (!entityType) return 'Entity';
  const map: Record<string, string> = {
    apiCollection: 'API Collection',
    apiEndpoint: 'API Endpoint',
    dashboardDataModel: 'Dashboard Model',
    database: 'Database',
    databaseSchema: 'Database Schema',
    dataProduct: 'Data Product',
    glossaryTerm: 'Glossary Term',
    mlmodel: 'ML Model',
    searchIndex: 'Search Index',
    storedProcedure: 'Stored Procedure',
  };
  if (map[entityType]) return map[entityType];

  return entityType.charAt(0).toUpperCase() + entityType.slice(1);
}
