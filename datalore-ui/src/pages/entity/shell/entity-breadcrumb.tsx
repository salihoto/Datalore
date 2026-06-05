import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  href?: string;
  label: string;
}

export function EntityBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      className="flex items-center gap-1 text-xs"
      data-testid="entity-breadcrumb">
      {items.map((it, i) => (
        <span className="contents" key={`${i}-${it.label}`}>
          {i > 0 ? (
            <ChevronRight className="text-muted-foreground/50 size-3 shrink-0" />
          ) : null}
          {it.href ? (
            <Link
              className={cn(
                'truncate transition-colors',
                i === items.length - 1
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:underline'
              )}
              to={it.href}>
              {it.label}
            </Link>
          ) : (
            <span
              className={cn(
                'truncate',
                i === items.length - 1
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground'
              )}>
              {it.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
