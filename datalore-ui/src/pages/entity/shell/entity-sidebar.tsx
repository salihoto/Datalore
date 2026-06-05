import { ChevronUp } from 'lucide-react';
import { ReactNode, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EntityRef, TagLabel } from '@/pages/entity/api';

function SidebarSection({
  action,
  children,
  defaultOpen = true,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  title: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <header className="flex items-center justify-between border-b px-4 py-2">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        <div className="flex items-center gap-1">
          {action}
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
      {open ? <div className="px-4 py-3">{children}</div> : null}
    </section>
  );
}

export function DataProductsSection({
  addAction,
  empty,
  products,
}: {
  addAction?: ReactNode;
  empty?: string;
  products?: EntityRef[];
}) {
  return (
    <SidebarSection action={addAction} title="Data Products">
      {products && products.length > 0 ? (
        <div className="flex flex-col gap-1">
          {products.map((p) => (
            <span className="text-foreground truncate text-xs" key={p.id}>
              {p.displayName ?? p.name}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-xs">
          {empty ?? 'Select a domain to add data product.'}
        </p>
      )}
    </SidebarSection>
  );
}

export function TagsSection({
  addAction,
  tags,
}: {
  addAction?: ReactNode;
  tags?: TagLabel[];
}) {
  return (
    <SidebarSection action={addAction} title="Tags">
      {tags && tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <Badge
              className="rounded-md text-[10px] font-normal"
              key={t.tagFQN}
              variant="secondary">
              {t.tagFQN}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-xs">No tags added</p>
      )}
    </SidebarSection>
  );
}

export function GlossaryTermsSection({
  addAction,
  terms,
}: {
  addAction?: ReactNode;
  terms?: TagLabel[];
}) {
  return (
    <SidebarSection action={addAction} title="Glossary Term">
      {terms && terms.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {terms.map((t) => (
            <Badge
              className="rounded-md text-[10px] font-normal"
              key={t.tagFQN}
              variant="secondary">
              {t.tagFQN}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-xs">No glossary terms added</p>
      )}
    </SidebarSection>
  );
}

export function EntitySidebar({ children }: { children: ReactNode }) {
  return (
    <aside
      className="flex w-72 shrink-0 flex-col gap-3"
      data-testid="entity-sidebar">
      {children}
    </aside>
  );
}
