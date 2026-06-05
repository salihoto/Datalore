import { ChevronRight, Database } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { SearchHit } from '@/pages/my-data/api';

function entityTypeLabel(index?: string): string {
  if (!index) return 'entity';

  return index.replace(/_search_index$/, '');
}

export function AssetList({ hits }: { hits: SearchHit[] }) {
  return (
    <ul className="flex flex-1 flex-col gap-1 overflow-y-auto">
      {hits.map((h) => {
        const src = h._source;
        const label = src.displayName ?? src.name ?? src.fullyQualifiedName ?? h._id;
        const type = src.entityType ?? entityTypeLabel(h._index);
        const owner = src.owners?.[0]?.displayName ?? src.owners?.[0]?.name;

        return (
          <li
            className="group hover:bg-accent/60 flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5"
            key={h._id}>
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-md">
                <Database className="text-muted-foreground size-3.5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{label}</div>
                <div className="text-muted-foreground truncate text-[11px]">
                  {type}
                  {owner ? ` · ${owner}` : ''}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {src.tags?.[0] ? (
                <Badge className="font-normal" variant="outline">
                  {src.tags[0].tagFQN.split('.').slice(-1)[0]}
                </Badge>
              ) : null}
              <ChevronRight className="text-muted-foreground size-3.5 opacity-0 group-hover:opacity-100" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
