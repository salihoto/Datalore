import { Lightbulb } from 'lucide-react';

import { LineageView } from '@/components/lineage/lineage-view';

export function LineagePage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="bg-card flex flex-col gap-1 rounded-xl border px-5 py-4">
        <h1 className="text-foreground flex items-center gap-2 text-lg font-semibold">
          Service Lineage
          <Lightbulb className="text-primary/70 size-4" />
        </h1>
        <p className="text-muted-foreground text-sm">
          Visualize the lineage to understand dependencies and relationships
          across your data.
        </p>
      </header>
      <LineageView height="calc(100vh - 220px)" />
    </div>
  );
}
