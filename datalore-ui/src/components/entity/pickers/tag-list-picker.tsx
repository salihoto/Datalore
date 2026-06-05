import { ReactNode, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { listTagsByClassification, TagItem } from '@/lib/api/tags';
import { cn } from '@/lib/utils';
import { TagLabel } from '@/pages/entity/api';

interface Props {
  children: ReactNode;
  classification: string;
  description?: string;
  onSave: (label: TagLabel | null) => Promise<void> | void;
  popoverAlign?: 'start' | 'center' | 'end';
  popoverWidth?: string;
  selectedFqn?: string;
  title: string;
}

function shortDescription(text?: string): string {
  if (!text) return '';
  const stripped = text.replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();
  if (stripped.length <= 120) return stripped;

  return stripped.slice(0, 117) + '…';
}

function makeLabel(tagFqn: string): TagLabel {
  return {
    labelType: 'Manual',
    source: 'Classification',
    state: 'Confirmed',
    tagFQN: tagFqn,
  };
}

export function TagListPicker({
  children,
  classification,
  description,
  onSave,
  popoverAlign = 'start',
  popoverWidth = 'w-96',
  selectedFqn,
  title,
}: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [picked, setPicked] = useState<string | undefined>(selectedFqn);

  useEffect(() => {
    if (open) setPicked(selectedFqn);
  }, [open, selectedFqn]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    listTagsByClassification(classification)
      .then((res) => {
        if (!cancelled) setItems(res.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, classification]);

  const commit = async (label: TagLabel | null) => {
    setWorking(true);
    try {
      await onSave(label);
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
          {description ? (
            <p className="text-muted-foreground mt-0.5 text-xs">
              {description}
            </p>
          ) : null}
        </div>

        {loading ? (
          <div className="text-muted-foreground p-4 text-xs">Loading…</div>
        ) : items.length === 0 ? (
          <div className="text-muted-foreground p-4 text-xs">
            No options found.
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ul className="flex flex-col gap-1 p-2" data-testid="card-list">
              {items.map((item) => {
                const fqn = item.fullyQualifiedName;
                const isPicked = picked === fqn;

                return (
                  <li key={fqn}>
                    <button
                      className={cn(
                        'flex w-full items-start gap-2 rounded-md border p-2 text-left transition-colors',
                        isPicked
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-accent'
                      )}
                      data-testid={`radio-btn-${fqn}`}
                      onClick={() => setPicked(fqn)}
                      type="button">
                      <span
                        className={cn(
                          'mt-0.5 size-3.5 shrink-0 rounded-full border',
                          isPicked
                            ? 'border-primary bg-primary'
                            : 'border-muted-foreground/40'
                        )}
                      />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-foreground text-sm font-medium">
                          {item.displayName ?? item.name}
                        </span>
                        {item.description ? (
                          <span className="text-muted-foreground line-clamp-2 text-xs">
                            {shortDescription(item.description)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="shrink-0 flex items-center justify-between border-t px-2 py-2">
          <Button
            disabled={working || !selectedFqn}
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
              onClick={() => void commit(picked ? makeLabel(picked) : null)}
              size="sm">
              {working ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
