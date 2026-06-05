import { ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import { cn } from '@/lib/utils';
import { fetchAggregation, FacetField, SelectedFilters } from '@/pages/explore/api';

import {
  ALL_CATEGORY,
  GOVERNANCE_CHILDREN,
  ROOT_CATEGORIES,
  RootCategory,
} from './types';

export interface ExploreSelection {
  entityTypes: string[];
  extraFilters: SelectedFilters;
  key: string;
  label: string;
}

/**
 * Internal model: every node in the tree has a path-based key, a label,
 * a level (0=root...4=schema), and the filters it implies when selected.
 * Higher-level nodes also have a child-loading strategy.
 */
type NodeLevel = 0 | 1 | 2 | 3 | 4;

interface TreeNode {
  childLevel?: NodeLevel | null;
  count?: number;
  iconUrl?: string | null;
  isLeaf?: boolean;
  key: string;
  label: string;
  level: NodeLevel;
  /** Filter values that this node applies when selected */
  selection: ExploreSelection;
}

interface ChildLoader {
  (node: TreeNode): Promise<TreeNode[]>;
}

const NODE_FIELD_PER_LEVEL: Record<number, FacetField | null> = {
  0: 'serviceType',
  1: 'service.displayName.keyword',
  2: 'database.name.keyword',
  3: 'databaseSchema.name.keyword',
  4: null,
};

/** For root categories that aren't `Databases`, the deep hierarchy stops at level 2 (service). */
function deepestLevelFor(rootKey: string): NodeLevel {
  return rootKey === 'databases' ? 4 : 2;
}

function rootSelection(cat: RootCategory): ExploreSelection {
  return {
    key: `root::${cat.key}`,
    label: cat.label,
    entityTypes: cat.entityTypes,
    extraFilters: {},
  };
}

function rootNode(cat: RootCategory): TreeNode {
  const isGovernance = cat.specialChildren === 'governance';

  return {
    key: `root::${cat.key}`,
    label: cat.label,
    level: 0,
    childLevel: isGovernance ? null : 1,
    isLeaf: false,
    selection: rootSelection(cat),
  };
}

function allSelection(): ExploreSelection {
  return {
    key: 'all',
    label: ALL_CATEGORY.label,
    entityTypes: [],
    extraFilters: {},
  };
}

function dedupBuckets(
  buckets: { count: number; key: string }[]
): { count: number; key: string }[] {
  const m = new Map<string, { count: number; key: string }>();
  for (const b of buckets) {
    const lower = b.key.toLowerCase().replace(/[_-]/g, '');
    const existing = m.get(lower);
    if (existing) existing.count += b.count;
    else m.set(lower, { key: lower, count: b.count });
  }

  return Array.from(m.values()).sort((a, b) => b.count - a.count);
}

function rawBuckets(buckets: { count: number; key: string }[]) {
  return [...buckets].sort((a, b) => b.count - a.count);
}

/**
 * Build a child loader: navigates levels by combining parent filters
 * with the appropriate aggregation field.
 */
function makeChildLoader(rootCat: RootCategory): ChildLoader {
  return async (node: TreeNode): Promise<TreeNode[]> => {
    // Governance leaves
    if (rootCat.specialChildren === 'governance' && node.level === 0) {
      return GOVERNANCE_CHILDREN.map((g) => ({
        key: `${node.key}::${g.key}`,
        label: g.label,
        level: 1,
        isLeaf: true,
        selection: {
          key: `${node.key}::${g.key}`,
          label: `${rootCat.label} · ${g.label}`,
          entityTypes: [g.entityType],
          extraFilters: {},
        },
      }));
    }

    const nextLevel = (node.level + 1) as NodeLevel;
    const field = NODE_FIELD_PER_LEVEL[node.level];
    if (!field) return [];

    const entityTypes =
      rootCat.serviceQueryEntityTypes ?? rootCat.entityTypes;
    const buckets = await fetchAggregation({
      entityTypes,
      field,
      filters: node.selection.extraFilters,
    });

    const sorted =
      node.level === 0 ? dedupBuckets(buckets) : rawBuckets(buckets);

    return sorted.map((b) => {
      const filterValue = b.key;
      const extraFilters: SelectedFilters = {
        ...node.selection.extraFilters,
        [field]: [filterValue],
      };
      const deepest = deepestLevelFor(rootCat.key);
      const isLeaf = nextLevel >= deepest;

      // Label: friendly for service types; raw otherwise
      const label =
        node.level === 0 ? getServiceLabel(filterValue) : filterValue;

      const iconUrl = node.level === 0 ? getServiceIcon(filterValue) : null;

      return {
        key: `${node.key}::${filterValue}`,
        label,
        level: nextLevel,
        childLevel: isLeaf ? null : ((nextLevel + 1) as NodeLevel),
        isLeaf,
        iconUrl,
        count: b.count,
        selection: {
          key: `${node.key}::${filterValue}`,
          label: `${rootCat.label} · ${label}`,
          entityTypes: rootCat.entityTypes,
          extraFilters,
        },
      };
    });
  };
}

function NodeRow({
  expanded,
  hasChildren,
  loading,
  node,
  onSelect,
  onToggle,
  selected,
}: {
  expanded: boolean;
  hasChildren: boolean;
  loading: boolean;
  node: TreeNode;
  onSelect: () => void;
  onToggle: () => void;
  selected: boolean;
}) {
  const indent = node.level * 10;

  return (
    <div
      className="flex items-center gap-0.5"
      style={{ paddingLeft: `${indent}px` }}>
      {hasChildren ? (
        <button
          aria-label={expanded ? 'Collapse' : 'Expand'}
          className="hover:bg-accent text-muted-foreground/60 flex size-5 shrink-0 items-center justify-center rounded transition-colors"
          onClick={onToggle}
          type="button">
          <ChevronRight
            className={cn(
              'size-3.5 transition-transform',
              expanded && 'rotate-90'
            )}
            strokeWidth={2}
          />
        </button>
      ) : (
        <span className="size-5 shrink-0" />
      )}
      <button
        className={cn(
          'group/cat flex flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
          selected
            ? 'bg-primary/10 text-primary font-medium'
            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
        )}
        data-testid={`tree-node-${node.key}`}
        onClick={onSelect}
        type="button">
        {node.iconUrl ? (
          <img
            alt=""
            className="bg-card size-4 shrink-0 rounded border p-px object-contain"
            src={node.iconUrl}
          />
        ) : node.level === 0 ? null : (
          <span className="bg-muted-foreground/40 size-1.5 shrink-0 rounded-full" />
        )}
        <span className="flex-1 truncate text-left">{node.label}</span>
        {node.count !== undefined ? (
          <span
            className={cn(
              'text-xs tabular-nums',
              selected ? 'text-primary/80' : 'text-muted-foreground/60'
            )}>
            {node.count.toLocaleString()}
          </span>
        ) : loading ? (
          <span className="text-muted-foreground/50 text-xs">…</span>
        ) : null}
      </button>
    </div>
  );
}

interface Props {
  counts: Record<string, number>;
  loading: boolean;
  onSelect: (sel: ExploreSelection) => void;
  selectedKey: string;
}

function categoryCount(counts: Record<string, number>, cat: RootCategory): number {
  let sum = 0;
  for (const t of cat.entityTypes) sum += counts[t] ?? 0;

  return sum;
}

interface RootSubtreeProps {
  category: RootCategory;
  initialCount: number;
  loader: ChildLoader;
  onSelect: (sel: ExploreSelection) => void;
  selectedKey: string;
}

function RootSubtree({
  category,
  initialCount,
  loader,
  onSelect,
  selectedKey,
}: RootSubtreeProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [childrenMap, setChildrenMap] = useState<Record<string, TreeNode[]>>(
    {}
  );
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const root = rootNode(category);

  const ensureChildren = useCallback(
    async (node: TreeNode) => {
      if (childrenMap[node.key] || loadingMap[node.key]) return;
      setLoadingMap((s) => ({ ...s, [node.key]: true }));
      try {
        const kids = await loader(node);
        setChildrenMap((s) => ({ ...s, [node.key]: kids }));
      } catch {
        setChildrenMap((s) => ({ ...s, [node.key]: [] }));
      } finally {
        setLoadingMap((s) => ({ ...s, [node.key]: false }));
      }
    },
    [childrenMap, loadingMap, loader]
  );

  const toggle = useCallback(
    async (node: TreeNode) => {
      const isOpen = expanded[node.key];
      setExpanded((s) => ({ ...s, [node.key]: !isOpen }));
      if (!isOpen) await ensureChildren(node);
    },
    [expanded, ensureChildren]
  );

  function renderNode(node: TreeNode): React.ReactNode {
    const hasChildren = !node.isLeaf;
    const isExpanded = Boolean(expanded[node.key]);
    const children = childrenMap[node.key];
    const isLoading = Boolean(loadingMap[node.key]);

    return (
      <div className="flex flex-col" key={node.key}>
        <NodeRow
          expanded={isExpanded}
          hasChildren={hasChildren}
          loading={isLoading}
          node={node}
          onSelect={() => onSelect(node.selection)}
          onToggle={() => toggle(node)}
          selected={selectedKey === node.key}
        />
        {hasChildren && isExpanded ? (
          <div className="flex flex-col">
            {isLoading && !children ? (
              <div
                className="text-muted-foreground/70 px-2 py-1 text-xs"
                style={{ paddingLeft: `${(node.level + 1) * 12 + 20}px` }}>
                Loading…
              </div>
            ) : children && children.length > 0 ? (
              children.map((c) => renderNode(c))
            ) : (
              <div
                className="text-muted-foreground/70 px-2 py-1 text-[11px]"
                style={{ paddingLeft: `${(node.level + 1) * 12 + 20}px` }}>
                No items
              </div>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  // Override the root node's count display with the precomputed total
  const rootWithCount: TreeNode = { ...root, count: initialCount };

  return renderNode(rootWithCount);
}

export function ExploreTree({ counts, loading, onSelect, selectedKey }: Props) {
  const total = Object.values(counts).reduce((s, n) => s + n, 0);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b px-3 py-3">
        <h3 className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
          Data Assets
        </h3>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {/* All Data Assets root (no expand) */}
        <NodeRow
          expanded={false}
          hasChildren={false}
          loading={false}
          node={{
            key: 'all',
            label: ALL_CATEGORY.label,
            level: 0,
            isLeaf: true,
            count: loading ? undefined : total,
            selection: allSelection(),
          }}
          onSelect={() => onSelect(allSelection())}
          onToggle={() => {}}
          selected={selectedKey === 'all'}
        />

        {ROOT_CATEGORIES.map((cat) => (
          <RootSubtree
            category={cat}
            initialCount={categoryCount(counts, cat)}
            key={cat.key}
            loader={makeChildLoader(cat)}
            onSelect={onSelect}
            selectedKey={selectedKey}
          />
        ))}
      </div>
    </div>
  );
}
