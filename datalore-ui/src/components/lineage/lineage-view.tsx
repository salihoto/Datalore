import '@xyflow/react/dist/style.css';

import {
  Background,
  Controls,
  type Edge,
  MarkerType,
  MiniMap,
  type Node,
  type NodeMouseHandler,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js';
import { toPng } from 'html-to-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  edgesAsArray,
  fetchEntityLineageByFqn,
  fetchPlatformLineage,
  type LineageEdge,
  type LineageEntity,
  type PlatformLineageResponse,
} from '@/lib/api/lineage';
import { LineageLayers, type LineageLayer } from './lineage-layers';
import { LineageNodeDrawer } from './lineage-node-drawer';
import { LineageSearch, type LineageSearchEntity } from './lineage-search';
import { type LineageConfig, LineageToolbar } from './lineage-toolbar';
import { ServiceNode, type ServiceNodeData } from './service-node';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 60;
const EDGE_COLOR = 'hsl(220 14% 60%)';
const EDGE_COLOR_HIGHLIGHTED = 'hsl(243 75% 59%)';
const EDGE_TYPE = 'default';

const nodeTypes = { service: ServiceNode };

interface LayoutResult {
  edges: Edge[];
  nodes: Node<ServiceNodeData>[];
}

const elk = new ELK();

async function layoutGraph(
  apiNodes: Record<string, { entity: LineageEntity }>,
  edges: LineageEdge[]
): Promise<LayoutResult> {
  const childNodes: ElkNode[] = Object.keys(apiNodes).map((fqn) => ({
    height: NODE_HEIGHT,
    id: fqn,
    width: NODE_WIDTH,
  }));

  const elkEdges: ElkExtendedEdge[] = [];
  const usedIds = new Set<string>();
  for (const e of edges) {
    const from = e.fromEntity.fullyQualifiedName;
    const to = e.toEntity.fullyQualifiedName;
    if (!apiNodes[from] || !apiNodes[to]) continue;
    const id = `${from}--->${to}`;
    if (usedIds.has(id)) continue;
    usedIds.add(id);
    elkEdges.push({ id, sources: [from], targets: [to] });
  }

  const elkRoot: ElkNode = {
    children: childNodes,
    edges: elkEdges,
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.edgeRouting': 'SPLINES',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.layered.crossingMinimization.semiInteractive': 'true',
      'elk.layered.nodePlacement.bk.fixedAlignment': 'BALANCED',
      'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
      'elk.layered.spacing.edgeNodeBetweenLayers': '40',
      'elk.layered.spacing.nodeNodeBetweenLayers': '120',
      'elk.layered.unnecessaryBendpoints': 'true',
      'elk.padding': '[top=24,left=24,bottom=24,right=24]',
      'elk.separateConnectedComponents': 'true',
      'elk.spacing.componentComponent': '60',
      'elk.spacing.nodeNode': '60',
    },
  };

  const laid = await elk.layout(elkRoot);

  const flowNodes: Node<ServiceNodeData>[] = [];
  for (const child of laid.children ?? []) {
    const n = apiNodes[child.id];
    if (!n) continue;
    flowNodes.push({
      data: {
        displayName: n.entity?.displayName,
        entity: n.entity,
        entityType: n.entity?.entityType ?? n.entity?.type,
        fqn: child.id,
        name: n.entity?.name ?? child.id,
        serviceType: n.entity?.serviceType,
      },
      id: child.id,
      position: { x: child.x ?? 0, y: child.y ?? 0 },
      type: 'service',
    });
  }

  const flowEdges: Edge[] = elkEdges.map((e) => ({
    id: e.id,
    markerEnd: {
      color: EDGE_COLOR,
      height: 16,
      type: MarkerType.ArrowClosed,
      width: 16,
    },
    source: e.sources[0],
    style: { stroke: EDGE_COLOR, strokeWidth: 1.75 },
    target: e.targets[0],
    type: EDGE_TYPE,
  }));

  return { edges: flowEdges, nodes: flowNodes };
}

function highlightedStyle(
  edges: Edge[],
  selectedFqn: string | null
): Edge[] {
  if (!selectedFqn) {
    return edges.map((e) => ({
      ...e,
      animated: false,
      markerEnd: {
        color: EDGE_COLOR,
        height: 16,
        type: MarkerType.ArrowClosed,
        width: 16,
      },
      style: { stroke: EDGE_COLOR, strokeWidth: 1.75 },
    }));
  }

  return edges.map((e) => {
    const isTouching = e.source === selectedFqn || e.target === selectedFqn;
    const color = isTouching ? EDGE_COLOR_HIGHLIGHTED : EDGE_COLOR;
    const width = isTouching ? 2.5 : 1.5;

    return {
      ...e,
      animated: isTouching,
      markerEnd: {
        color,
        height: 16,
        type: MarkerType.ArrowClosed,
        width: 16,
      },
      style: { opacity: isTouching ? 1 : 0.35, stroke: color, strokeWidth: width },
    };
  });
}

function mergeMany(
  base: PlatformLineageResponse | null,
  expansions: PlatformLineageResponse[]
): PlatformLineageResponse | null {
  if (!base) return null;
  let merged = base;
  for (const next of expansions) {
    merged = {
      downstreamEdges: {
        ...(typeof merged.downstreamEdges === 'object'
          ? merged.downstreamEdges
          : {}),
        ...(typeof next.downstreamEdges === 'object'
          ? next.downstreamEdges
          : {}),
      },
      nodes: { ...merged.nodes, ...next.nodes },
      upstreamEdges: {
        ...(typeof merged.upstreamEdges === 'object' ? merged.upstreamEdges : {}),
        ...(typeof next.upstreamEdges === 'object' ? next.upstreamEdges : {}),
      },
    };
  }

  return merged;
}

interface Props {
  /** Height of the canvas (CSS value). Default `60vh`. */
  height?: string;
  /** When provided, fetches entity-rooted lineage; otherwise platform-wide service lineage. */
  rootEntity?: { fqn: string; type: string };
}

function InnerLineage({ height, rootEntity }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [baseData, setBaseData] = useState<PlatformLineageResponse | null>(null);
  const [expansions, setExpansions] = useState<
    Record<string, PlatformLineageResponse>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFqn, setSelectedFqn] = useState<string | null>(null);

  const [config, setConfig] = useState<LineageConfig>({
    downstreamDepth: 2,
    upstreamDepth: 2,
  });
  const [layer, setLayer] = useState<LineageLayer>('service');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchSelected, setSearchSelected] =
    useState<LineageSearchEntity | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportName, setExportName] = useState('lineage');
  const [exporting, setExporting] = useState(false);

  const effectiveRoot = useMemo(() => {
    if (rootEntity) return rootEntity;
    if (searchSelected) {
      return { fqn: searchSelected.fqn, type: searchSelected.entityType };
    }

    return undefined;
  }, [rootEntity, searchSelected]);

  // Fetch base data on root/config/layer changes
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setExpansions({});
      try {
        const res = effectiveRoot
          ? await fetchEntityLineageByFqn(effectiveRoot.type, effectiveRoot.fqn, {
              downstreamDepth: config.downstreamDepth,
              upstreamDepth: config.upstreamDepth,
            })
          : await fetchPlatformLineage({
              downstreamDepth: config.downstreamDepth,
              upstreamDepth: config.upstreamDepth,
              view: layer,
            });
        if (!cancelled) setBaseData(res);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [effectiveRoot, config, layer]);

  // Track fullscreen state
  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);

    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen();
    }
  }, []);

  const data = useMemo(
    () => mergeMany(baseData, Object.values(expansions)),
    [baseData, expansions]
  );

  const expandedFqns = useMemo(
    () => new Set(Object.keys(expansions)),
    [expansions]
  );

  const onExpand = useCallback(
    async (fqn: string, entityType: string) => {
      if (expansions[fqn]) return;
      try {
        const res = await fetchEntityLineageByFqn(entityType, fqn, {
          downstreamDepth: config.downstreamDepth,
          upstreamDepth: config.upstreamDepth,
        });
        setExpansions((prev) => ({ ...prev, [fqn]: res }));
      } catch {
        /* ignore */
      }
    },
    [expansions, config]
  );

  const onCollapse = useCallback((fqn: string) => {
    setExpansions((prev) => {
      if (!prev[fqn]) return prev;
      const next = { ...prev };
      delete next[fqn];

      return next;
    });
  }, []);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ServiceNodeData>>(
    []
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    if (!data) {
      setNodes([]);
      setEdges([]);

      return;
    }
    let cancelled = false;
    const allEdges = [
      ...edgesAsArray(data.upstreamEdges),
      ...edgesAsArray(data.downstreamEdges),
    ];
    layoutGraph(data.nodes ?? {}, allEdges).then((res) => {
      if (cancelled) return;
      setNodes(
        res.nodes.map((n) => ({
          ...n,
          data: {
            ...n.data,
            expanded: expandedFqns.has(n.id),
            onCollapse,
            onExpand,
            selected: n.id === selectedFqn,
          },
        }))
      );
      setEdges(highlightedStyle(res.edges, selectedFqn));
    });

    return () => {
      cancelled = true;
    };
  }, [data, setNodes, setEdges]);

  useEffect(() => {
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        data: {
          ...n.data,
          expanded: expandedFqns.has(n.id),
          onCollapse,
          onExpand,
          selected: n.id === selectedFqn,
        },
      }))
    );
    setEdges((prev) => highlightedStyle(prev, selectedFqn));
  }, [selectedFqn, expandedFqns, onExpand, onCollapse, setNodes, setEdges]);

  const handleNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedFqn(node.id);
  }, []);

  const handlePaneClick = useCallback(() => {
    setSelectedFqn(null);
  }, []);

  const selectedEntity: LineageEntity | null = useMemo(() => {
    if (!selectedFqn || !data) return null;

    return data.nodes?.[selectedFqn]?.entity ?? null;
  }, [selectedFqn, data]);

  const handleSearchSelect = useCallback(
    (entity: LineageSearchEntity | null) => {
      setSearchSelected(entity);
      setSelectedFqn(null);
    },
    []
  );

  const runExport = useCallback(async () => {
    const el = containerRef.current?.querySelector(
      '.react-flow__viewport'
    ) as HTMLElement | null;
    if (!el) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(el, {
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `${exportName || 'lineage'}.png`;
      link.href = dataUrl;
      link.click();
      setExportOpen(false);
    } catch {
      /* ignore */
    } finally {
      setExporting(false);
    }
  }, [exportName]);

  const showSearch = !rootEntity;
  const leftSlot = showSearch ? (
    <LineageSearch onSelect={handleSearchSelect} selected={searchSelected} />
  ) : null;

  if (loading) {
    return (
      <div
        className="bg-card text-muted-foreground flex items-center justify-center rounded-xl border text-sm"
        style={{ height: height ?? '60vh' }}>
        Loading lineage…
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="bg-destructive/10 text-destructive border-destructive/40 flex items-center justify-center rounded-xl border text-sm"
        style={{ height: height ?? '60vh' }}>
        {error}
      </div>
    );
  }

  return (
    <div
      className="bg-card relative overflow-hidden rounded-xl border"
      data-testid="lineage-container"
      ref={containerRef}
      style={{ height: height ?? '60vh' }}>
      <LineageToolbar
        config={config}
        isFullscreen={isFullscreen}
        leftSlot={leftSlot}
        onConfigChange={setConfig}
        onExport={() => {
          setExportName(searchSelected?.label ?? rootEntity?.fqn ?? 'lineage');
          setExportOpen(true);
        }}
        onToggleFullscreen={toggleFullscreen}
      />
      {!effectiveRoot ? (
        <LineageLayers onChange={setLayer} value={layer} />
      ) : null}
      {nodes.length === 0 ? (
        <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
          {searchSelected
            ? 'No lineage for this entity.'
            : 'No lineage data.'}
        </div>
      ) : (
        <ReactFlow
          edges={edges}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.1}
          nodes={nodes}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onNodesChange={onNodesChange}
          onPaneClick={handlePaneClick}
          proOptions={{ hideAttribution: true }}>
          <Background gap={16} size={1} />
          <Controls position="bottom-right" showInteractive={false} />
          <MiniMap pannable position="bottom-left" zoomable />
        </ReactFlow>
      )}
      <LineageNodeDrawer
        entity={selectedEntity}
        onClose={() => setSelectedFqn(null)}
      />
      <Dialog onOpenChange={setExportOpen} open={exportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Export Lineage</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="export-name">File name</Label>
              <Input
                data-testid="export-name"
                id="export-name"
                onChange={(e) => setExportName(e.target.value)}
                placeholder="lineage"
                value={exportName}
              />
              <span className="text-muted-foreground text-xs">
                Exports as PNG.
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setExportOpen(false)}
              size="sm"
              variant="ghost">
              Cancel
            </Button>
            <Button
              data-testid="export-confirm"
              disabled={exporting}
              onClick={runExport}
              size="sm">
              {exporting ? 'Exporting…' : 'Export'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function LineageView(props: Props) {
  return (
    <ReactFlowProvider>
      <InnerLineage {...props} />
    </ReactFlowProvider>
  );
}
