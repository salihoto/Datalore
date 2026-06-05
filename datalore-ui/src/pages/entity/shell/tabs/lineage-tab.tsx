import { LineageView } from '@/components/lineage/lineage-view';

export function LineageTab({
  entityFqn,
  entityType,
}: {
  entityFqn: string;
  entityType: string;
}) {
  return <LineageView rootEntity={{ fqn: entityFqn, type: entityType }} />;
}
