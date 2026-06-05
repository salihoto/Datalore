import { Key, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TableConstraint } from '@/pages/entity/api';

export function TableConstraintsSection({
  constraints,
}: {
  constraints?: TableConstraint[];
}) {
  const [open, setOpen] = useState(true);

  if (!constraints || constraints.length === 0) return null;

  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <h3 className="text-sm font-semibold tracking-tight">
          Table Constraints
        </h3>
        <div className="flex items-center gap-1">
          <Button
            className="text-muted-foreground hover:text-foreground size-6"
            size="icon"
            variant="ghost">
            <Plus className="size-3.5" />
          </Button>
          <Button
            className="text-muted-foreground hover:text-foreground size-6"
            onClick={() => setOpen((v) => !v)}
            size="icon"
            variant="ghost">
            <ChevronUp
              className={cn(
                'size-3.5 transition-transform',
                !open && 'rotate-180'
              )}
            />
          </Button>
        </div>
      </header>
      {open ? (
        <div className="flex flex-col gap-3 px-4 py-3">
          {constraints.map((c, i) => (
            <div className="flex flex-col gap-1.5" key={i}>
              <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide">
                <Key className="size-3" />
                {c.constraintType.replace(/_/g, ' ')}
              </div>
              <ul className="flex flex-col gap-1">
                {c.columns.map((col) => (
                  <li className="text-sm font-mono" key={col}>
                    {col}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
