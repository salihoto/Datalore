import { Download, Maximize2, Minimize2, Settings2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';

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
import { Label } from '@/components/ui/label';

export interface LineageConfig {
  downstreamDepth: number;
  upstreamDepth: number;
}

interface Props {
  config: LineageConfig;
  isFullscreen: boolean;
  /** Slot for content on the left (typically the entity search input). */
  leftSlot?: ReactNode;
  onConfigChange: (next: LineageConfig) => void;
  onExport?: () => void;
  onToggleFullscreen: () => void;
}

export function LineageToolbar({
  config,
  isFullscreen,
  leftSlot,
  onConfigChange,
  onExport,
  onToggleFullscreen,
}: Props) {
  const [open, setOpen] = useState(false);
  const [draftUp, setDraftUp] = useState(config.upstreamDepth);
  const [draftDown, setDraftDown] = useState(config.downstreamDepth);

  const onSubmit = () => {
    onConfigChange({
      downstreamDepth: Math.max(0, Math.min(10, draftDown || 0)),
      upstreamDepth: Math.max(0, Math.min(10, draftUp || 0)),
    });
    setOpen(false);
  };

  return (
    <div
      className="absolute inset-x-3 top-3 z-10 flex items-center gap-2"
      data-testid="lineage-toolbar">
      <div className="flex flex-1 items-center gap-2">{leftSlot}</div>
      <div className="flex items-center gap-1">
        {onExport ? (
          <Button
            className="bg-card size-8"
            data-testid="export-button"
            onClick={onExport}
            size="icon"
            title="Export"
            variant="outline">
            <Download className="size-4" />
          </Button>
        ) : null}
        <Dialog
          onOpenChange={(v) => {
            setOpen(v);
            if (v) {
              setDraftUp(config.upstreamDepth);
              setDraftDown(config.downstreamDepth);
            }
          }}
          open={open}>
          <DialogTrigger asChild>
            <Button
              className="bg-card size-8"
              data-testid="lineage-config"
              size="icon"
              title="Configure depths"
              variant="outline">
              <Settings2 className="size-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Lineage Config</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="upstreamDepth">Upstream Depth</Label>
                <Input
                  data-testid="field-upstream"
                  id="upstreamDepth"
                  max={10}
                  min={0}
                  onChange={(e) => setDraftUp(parseInt(e.target.value, 10) || 0)}
                  type="number"
                  value={draftUp}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="downstreamDepth">Downstream Depth</Label>
                <Input
                  data-testid="field-downstream"
                  id="downstreamDepth"
                  max={10}
                  min={0}
                  onChange={(e) =>
                    setDraftDown(parseInt(e.target.value, 10) || 0)
                  }
                  type="number"
                  value={draftDown}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setOpen(false)} size="sm" variant="ghost">
                Cancel
              </Button>
              <Button onClick={onSubmit} size="sm">
                OK
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          className="bg-card size-8"
          data-testid="lineage-fullscreen"
          onClick={onToggleFullscreen}
          size="icon"
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          variant="outline">
          {isFullscreen ? (
            <Minimize2 className="size-4" />
          ) : (
            <Maximize2 className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
