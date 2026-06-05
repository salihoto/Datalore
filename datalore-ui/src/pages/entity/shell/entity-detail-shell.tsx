import { ReactNode, useState } from 'react';

import { BaseEntity } from '@/pages/entity/api';
import { BreadcrumbItem, EntityBreadcrumb } from './entity-breadcrumb';
import { EntityHeader } from './entity-header';
import { EntitySidebar } from './entity-sidebar';
import { EntityTab, EntityTabs } from './entity-tabs';
import { MetadataPills } from './metadata-pills';

export { MetadataPill, MetadataPills } from './metadata-pills';
export type { EntityTab } from './entity-tabs';

interface Props {
  breadcrumb: BreadcrumbItem[];
  defaultTab?: string;
  entity: BaseEntity;
  /** New API: a fully-rendered header (title + pill bar). Migrated pages use this. */
  header?: ReactNode;
  /** Legacy API: title-bar callbacks + pill bar contents. Pre-EntityProvider pages still use these. */
  isFollowing?: boolean;
  metadataPills?: ReactNode;
  onDownvote?: () => void;
  onFollow?: () => void;
  onUpvote?: () => void;
  sidebarExtras?: ReactNode;
  subtitle?: string;
  tabs: EntityTab[];
}

export function EntityDetailShell({
  breadcrumb,
  defaultTab,
  entity,
  header,
  isFollowing,
  metadataPills,
  onDownvote,
  onFollow,
  onUpvote,
  sidebarExtras,
  subtitle,
  tabs,
}: Props) {
  const [activeKey, setActiveKey] = useState<string>(
    defaultTab ?? tabs[0]?.key ?? ''
  );
  const active = tabs.find((t) => t.key === activeKey) ?? tabs[0];

  const handleCopy = () => {
    try {
      void navigator.clipboard.writeText(entity.fullyQualifiedName);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <EntityBreadcrumb items={breadcrumb} />

      {header ?? (
        <>
          <EntityHeader
            copyText={entity.fullyQualifiedName}
            entity={entity}
            isFollowing={isFollowing}
            onCopy={handleCopy}
            onDownvote={onDownvote}
            onFollow={onFollow}
            onUpvote={onUpvote}
            subtitle={subtitle}
          />
          <MetadataPills>{metadataPills}</MetadataPills>
        </>
      )}

      <div className="border-b">
        <EntityTabs
          activeKey={active?.key ?? ''}
          onChange={setActiveKey}
          tabs={tabs}
        />
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        <main className="min-w-0 flex-1">
          {active?.placeholder ? (
            <div className="bg-card text-muted-foreground flex h-64 flex-col items-center justify-center rounded-xl border text-center">
              <p className="text-sm font-medium">{active.label}</p>
              <p className="text-xs">Coming soon — placeholder tab.</p>
            </div>
          ) : (
            (active?.render?.() ?? null)
          )}
        </main>
        <EntitySidebar>{sidebarExtras}</EntitySidebar>
      </div>
    </div>
  );
}
