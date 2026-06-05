import { Globe, Layers, Package } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type LineageLayer = 'service' | 'domain' | 'dataProduct';

interface Props {
  onChange: (next: LineageLayer) => void;
  value: LineageLayer;
}

const OPTIONS: Array<{ icon: typeof Layers; label: string; value: LineageLayer }> = [
  { icon: Layers, label: 'Service', value: 'service' },
  { icon: Globe, label: 'Domain', value: 'domain' },
  { icon: Package, label: 'Data Product', value: 'dataProduct' },
];

export function LineageLayers({ onChange, value }: Props) {
  return (
    <div
      className="bg-card absolute bottom-3 left-3 z-10 flex items-center gap-1 rounded-md border p-1 shadow-sm"
      data-testid="lineage-layer-btn">
      {OPTIONS.map((o) => {
        const Icon = o.icon;
        const active = o.value === value;

        return (
          <Button
            className={cn(
              'h-7 gap-1.5 text-[11px]',
              active && 'bg-accent text-foreground'
            )}
            data-testid={`lineage-layer-${o.value}-btn`}
            key={o.value}
            onClick={() => onChange(o.value)}
            size="sm"
            variant="ghost">
            <Icon className="size-3.5" />
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}
