import { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface EntityTab {
  count?: number;
  key: string;
  label: string;
  /** When true, render with placeholder content (not yet implemented) */
  placeholder?: boolean;
  render?: () => ReactNode;
}

interface Props {
  activeKey: string;
  onChange: (key: string) => void;
  tabs: EntityTab[];
}

export function EntityTabs({ activeKey, onChange, tabs }: Props) {
  return (
    <nav
      className="-mb-px flex items-center gap-1 overflow-x-auto"
      data-testid="entity-tabs">
      {tabs.map((tab) => {
        const active = tab.key === activeKey;

        return (
          <button
            className={cn(
              'group/tab relative flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors',
              active
                ? 'border-primary text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
            data-testid={`tab-${tab.key}`}
            key={tab.key}
            onClick={() => onChange(tab.key)}
            type="button">
            {tab.label}
            {tab.count !== undefined ? (
              <Badge
                className={cn(
                  'rounded-md text-[10px] font-medium tabular-nums',
                  active
                    ? 'bg-primary/15 text-primary'
                    : 'bg-muted text-muted-foreground'
                )}
                variant="secondary">
                {tab.count}
              </Badge>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
