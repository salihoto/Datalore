import { Handle, Position } from '@xyflow/react';
import { Loader2, Minus, Plus } from 'lucide-react';
import { type MouseEvent, useState } from 'react';

import { getEntityTypeIcon } from '@/lib/entity/entity-icons';
import { getServiceIcon } from '@/lib/services/service-icons';
import type { LineageEntity } from '@/lib/api/lineage';
import { cn } from '@/lib/utils';

export interface ServiceNodeData {
  displayName?: string;
  entity?: LineageEntity;
  entityType?: string;
  expanded?: boolean;
  fqn: string;
  name: string;
  onCollapse?: (fqn: string) => void;
  onExpand?: (fqn: string, entityType: string) => void | Promise<void>;
  selected?: boolean;
  serviceType?: string;
  [key: string]: unknown;
}

export function ServiceNode({ data }: { data: ServiceNodeData }) {
  const icon = data.serviceType ? getServiceIcon(data.serviceType) : undefined;
  const Fallback = getEntityTypeIcon(data.entityType);
  const label = data.displayName ?? data.name;
  const [busy, setBusy] = useState(false);

  const handleToggle = async (e: MouseEvent) => {
    e.stopPropagation();
    if (busy) return;
    if (data.expanded) {
      data.onCollapse?.(data.fqn);

      return;
    }
    if (!data.onExpand || !data.entityType) return;
    setBusy(true);
    try {
      await data.onExpand(data.fqn, data.entityType);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Handle position={Position.Left} type="target" />
      <div
        className={cn(
          'bg-card group/node flex min-w-[200px] cursor-pointer items-center gap-2 rounded-md border px-3 py-2 shadow-sm transition-colors hover:border-primary/60',
          data.selected && 'border-primary ring-2 ring-primary/30'
        )}>
        <div className="flex size-6 shrink-0 items-center justify-center">
          {icon ? (
            <img alt="" className="size-full object-contain" src={icon} />
          ) : (
            <Fallback className="text-muted-foreground size-4" />
          )}
        </div>
        <span className="text-foreground flex-1 truncate text-sm font-medium">
          {label}
        </span>
        {data.onExpand && data.entityType ? (
          <button
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded border text-xs transition-all',
              'opacity-0 group-hover/node:opacity-100',
              data.expanded
                ? 'border-primary/40 bg-primary/10 text-primary opacity-100'
                : 'border-muted-foreground/30 hover:border-primary/40 hover:text-primary'
            )}
            data-testid={`lineage-${data.expanded ? 'collapse' : 'expand'}-${data.fqn}`}
            disabled={busy}
            onClick={handleToggle}
            title={data.expanded ? 'Collapse lineage' : 'Expand lineage'}
            type="button">
            {busy ? (
              <Loader2 className="size-3 animate-spin" />
            ) : data.expanded ? (
              <Minus className="size-3" />
            ) : (
              <Plus className="size-3" />
            )}
          </button>
        ) : null}
      </div>
      <Handle position={Position.Right} type="source" />
    </>
  );
}
