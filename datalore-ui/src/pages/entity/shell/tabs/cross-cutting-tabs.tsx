import { EntityTab } from '@/pages/entity/shell/entity-detail-shell';

import { ActivityTab } from './activity-tab';
import { ContractTab } from './contract-tab';
import { CustomPropertiesTab } from './custom-properties-tab';
import { LineageTab } from './lineage-tab';

interface Opts {
  entityFqn: string;
  entityType: string;
  extension?: Record<string, unknown> | null;
  includeLineage?: boolean;
}

export function buildCrossCuttingTabs({
  entityFqn,
  entityType,
  extension,
  includeLineage = true,
}: Opts): EntityTab[] {
  const tabs: EntityTab[] = [
    {
      key: 'activity',
      label: 'Activity Feeds & Tasks',
      render: () => (
        <ActivityTab entityFqn={entityFqn} entityType={entityType} />
      ),
    },
  ];

  if (includeLineage) {
    tabs.push({
      key: 'lineage',
      label: 'Lineage',
      render: () => (
        <LineageTab entityFqn={entityFqn} entityType={entityType} />
      ),
    });
  }

  tabs.push(
    {
      key: 'contract',
      label: 'Contract',
      render: () => <ContractTab />,
    },
    {
      key: 'custom-properties',
      label: 'Custom Properties',
      render: () => (
        <CustomPropertiesTab
          entityExtension={extension}
          entityType={entityType}
        />
      ),
    }
  );

  return tabs;
}
