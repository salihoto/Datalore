import { ChevronRight } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { DomainNode, fetchDomainHierarchy } from '@/lib/api/domains';
import { cn } from '@/lib/utils';
import { EntityRef } from '@/pages/entity/api';

interface Props {
  children: ReactNode;
  onSave: (domain: EntityRef | null) => Promise<void> | void;
  popoverAlign?: 'start' | 'center' | 'end';
  popoverWidth?: string;
  selected?: EntityRef;
  title?: string;
}

function nodeToRef(node: DomainNode): EntityRef {
  return {
    description: node.description,
    displayName: node.displayName ?? node.name,
    fullyQualifiedName: node.fullyQualifiedName,
    id: node.id,
    name: node.name,
    type: 'domain',
  };
}

function filterTree(nodes: DomainNode[], query: string): DomainNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const out: DomainNode[] = [];
  for (const n of nodes) {
    const matched = (n.displayName ?? n.name).toLowerCase().includes(q);
    const childMatches = filterTree(n.children ?? [], q);
    if (matched || childMatches.length > 0) {
      out.push({ ...n, children: childMatches });
    }
  }

  return out;
}

function TreeNode({
  expanded,
  node,
  onPick,
  onToggle,
  pickedFqn,
}: {
  expanded: Set<string>;
  node: DomainNode;
  onPick: (n: DomainNode) => void;
  onToggle: (fqn: string) => void;
  pickedFqn?: string;
}) {
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isOpen = expanded.has(node.fullyQualifiedName);
  const isPicked = pickedFqn === node.fullyQualifiedName;

  return (
    <li>
      <div
        className={cn(
          'flex items-center gap-1 rounded-md px-1 py-1 text-sm',
          isPicked ? 'bg-primary/10 text-primary' : 'hover:bg-accent'
        )}>
        {hasChildren ? (
          <button
            className="text-muted-foreground hover:text-foreground size-4"
            onClick={() => onToggle(node.fullyQualifiedName)}
            type="button">
            <ChevronRight
              className={cn(
                'size-3.5 transition-transform',
                isOpen && 'rotate-90'
              )}
            />
          </button>
        ) : (
          <span className="size-4" />
        )}
        <button
          className="flex-1 truncate text-left"
          data-testid={`tag-${node.name}`}
          onClick={() => onPick(node)}
          type="button">
          {node.displayName ?? node.name}
        </button>
      </div>
      {hasChildren && isOpen ? (
        <ul className="ml-3 flex flex-col border-l">
          {(node.children ?? []).map((c) => (
            <div className="pl-2" key={c.fullyQualifiedName}>
              <TreeNode
                expanded={expanded}
                node={c}
                onPick={onPick}
                onToggle={onToggle}
                pickedFqn={pickedFqn}
              />
            </div>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function DomainTreePicker({
  children,
  onSave,
  popoverAlign = 'start',
  popoverWidth = 'w-80',
  selected,
  title = 'Domain',
}: Props) {
  const [open, setOpen] = useState(false);
  const [tree, setTree] = useState<DomainNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<EntityRef | undefined>(selected);

  useEffect(() => {
    if (open) {
      setPicked(selected);
      setQuery('');
    }
  }, [open, selected]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    fetchDomainHierarchy(50)
      .then((res) => {
        if (!cancelled) setTree(res.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setTree([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const filtered = useMemo(() => filterTree(tree, query), [tree, query]);

  const toggleExpand = (fqn: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(fqn)) next.delete(fqn);
      else next.add(fqn);

      return next;
    });
  };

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

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align={popoverAlign}
        className={cn('flex max-h-[70vh] flex-col p-0', popoverWidth)}>
        <div className="shrink-0 border-b px-3 py-2">
          <p className="text-sm font-semibold tracking-tight">{title}</p>
        </div>
        <div className="shrink-0 border-b p-2">
          <Input
            className="h-8 text-sm"
            data-testid="searchbar"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            value={query}
          />
        </div>

        {loading ? (
          <div className="text-muted-foreground p-4 text-xs">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="text-muted-foreground p-4 text-xs">
            No domains found.
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ul
              className="flex flex-col p-2"
              data-testid="domain-selectable-tree">
              {filtered.map((n) => (
                <TreeNode
                  expanded={expanded}
                  key={n.fullyQualifiedName}
                  node={n}
                  onPick={(node) => setPicked(nodeToRef(node))}
                  onToggle={toggleExpand}
                  pickedFqn={picked?.fullyQualifiedName}
                />
              ))}
            </ul>
          </div>
        )}

        <div className="shrink-0 flex items-center justify-between border-t px-2 py-2">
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
        </div>
      </PopoverContent>
    </Popover>
  );
}
