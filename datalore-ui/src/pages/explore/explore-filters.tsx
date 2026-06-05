import { getServiceLabel } from '@/lib/services/service-icons';
import { FacetBucket, FacetField, SelectedFilters } from '@/pages/explore/api';
import { FilterChip } from '@/pages/explore/filter-chip';

interface FilterConfig {
  field: FacetField;
  label: string;
  renderValue?: (key: string) => string;
}

function formatEntityType(t: string): string {
  return t
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

const FILTER_CONFIG: FilterConfig[] = [
  {
    field: 'entityType.keyword',
    label: 'Data Assets',
    renderValue: formatEntityType,
  },
  { field: 'domains.displayName.keyword', label: 'Domains' },
  { field: 'owners.displayName.keyword', label: 'Owners' },
  { field: 'tags.tagFQN', label: 'Tag' },
  { field: 'tier.tagFQN', label: 'Tier' },
  { field: 'certification.tagLabel.tagFQN', label: 'Certification' },
  { field: 'service.displayName.keyword', label: 'Service' },
  {
    field: 'serviceType',
    label: 'Service Type',
    renderValue: getServiceLabel,
  },
];

interface Props {
  aggregations: Record<string, FacetBucket[]>;
  loading: boolean;
  onChange: (next: SelectedFilters) => void;
  selected: SelectedFilters;
}

export function ExploreFilters({
  aggregations,
  loading,
  onChange,
  selected,
}: Props) {
  const updateField = (field: FacetField) => (values: string[]) => {
    const next = { ...selected };
    if (values.length === 0) {
      delete next[field];
    } else {
      next[field] = values;
    }
    onChange(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {FILTER_CONFIG.map((cfg) => (
        <FilterChip
          buckets={aggregations[cfg.field] ?? []}
          field={cfg.field}
          key={cfg.field}
          label={cfg.label}
          loading={loading}
          onChange={updateField(cfg.field)}
          renderValue={cfg.renderValue}
          selected={selected[cfg.field] ?? []}
        />
      ))}
    </div>
  );
}
