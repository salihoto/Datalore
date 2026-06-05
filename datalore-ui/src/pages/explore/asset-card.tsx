import { ChevronRight, Folder } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import { cn } from '@/lib/utils';
import { SearchHit } from '@/pages/my-data/api';

function relativeTime(ms?: number): string {
  if (!ms) return '';
  const delta = Date.now() - ms;
  if (delta < 60_000) return 'just now';
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)}m ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)}h ago`;

  return `${Math.floor(delta / 86_400_000)}d ago`;
}

function entityTypeLabel(t?: string): string {
  if (!t) return '';

  return t
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

interface PathSegment {
  href: string;
  label: string;
}

function buildPathSegments(entityType: string, fqn: string): PathSegment[] {
  const parts = fqn.split('.');
  if (parts.length === 0) return [];

  switch (entityType) {
    case 'table':
    case 'storedProcedure':
    case 'databaseSchema':
    case 'database': {
      const out: PathSegment[] = [];
      if (parts[0]) {
        out.push({
          label: parts[0],
          href: `/service/databaseServices/${parts[0]}`,
        });
      }
      if (parts[1]) {
        out.push({
          label: parts[1],
          href: `/database/${parts.slice(0, 2).join('.')}`,
        });
      }
      if (parts[2]) {
        out.push({
          label: parts[2],
          href: `/databaseSchema/${parts.slice(0, 3).join('.')}`,
        });
      }

      // For tables/storedProcedures we drop the last segment from the path (it's the entity name)
      if (
        entityType === 'table' ||
        entityType === 'storedProcedure' ||
        entityType === 'databaseSchema'
      ) {
        const limit = entityType === 'databaseSchema' ? 2 : 3;

        return out.slice(0, limit);
      }
      // For database, drop last (which is the db name itself)
      return out.slice(0, 1);
    }
    case 'dashboard':
    case 'chart':
    case 'dashboardDataModel': {
      const out: PathSegment[] = [];
      if (parts[0]) {
        out.push({
          label: parts[0],
          href: `/service/dashboardServices/${parts[0]}`,
        });
      }

      return out;
    }
    case 'pipeline': {
      if (parts[0]) {
        return [
          {
            label: parts[0],
            href: `/service/pipelineServices/${parts[0]}`,
          },
        ];
      }

      return [];
    }
    case 'topic': {
      if (parts[0]) {
        return [
          {
            label: parts[0],
            href: `/service/messagingServices/${parts[0]}`,
          },
        ];
      }

      return [];
    }
    case 'mlmodel': {
      if (parts[0]) {
        return [
          {
            label: parts[0],
            href: `/service/mlmodelServices/${parts[0]}`,
          },
        ];
      }

      return [];
    }
    case 'container': {
      if (parts[0]) {
        return [
          { label: parts[0], href: `/service/storageServices/${parts[0]}` },
        ];
      }

      return [];
    }
    case 'apiEndpoint':
    case 'apiCollection': {
      const out: PathSegment[] = [];
      if (parts[0]) {
        out.push({
          label: parts[0],
          href: `/service/apiServices/${parts[0]}`,
        });
      }
      if (parts[1] && entityType === 'apiEndpoint') {
        out.push({
          label: parts[1],
          href: `/apiCollection/${parts.slice(0, 2).join('.')}`,
        });
      }

      return out;
    }
    case 'file':
    case 'directory':
    case 'spreadsheet':
    case 'worksheet': {
      if (parts[0]) {
        return [{ label: parts[0], href: `/service/driveServices/${parts[0]}` }];
      }

      return [];
    }
    default: {
      // Fallback: render parts as plain segments (no links)
      return parts.slice(0, -1).map((p) => ({ label: p, href: '#' }));
    }
  }
}

export function AssetCard({
  hit,
  onSelect,
  selected,
}: {
  hit: SearchHit;
  onSelect?: () => void;
  selected?: boolean;
}) {
  const src = hit._source;
  const serviceType = src.serviceType ?? '';
  const icon = getServiceIcon(serviceType);
  const name = src.displayName ?? src.name ?? hit._id;
  const fqn = src.fullyQualifiedName ?? '';
  const segments = buildPathSegments(src.entityType ?? '', fqn);

  return (
    <div
      className={cn(
        'group bg-card flex w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all',
        selected
          ? 'border-primary/60 ring-primary/30 bg-primary/5 ring-2'
          : 'hover:border-primary/30 hover:bg-accent/30'
      )}
      data-testid={`asset-card-${hit._id}`}
      onClick={onSelect}
      role="button">
      <div className="bg-muted flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1.5">
        {icon ? (
          <img
            alt={getServiceLabel(serviceType)}
            className="size-full object-contain"
            loading="lazy"
            src={icon}
          />
        ) : (
          <Folder className="text-muted-foreground size-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        {segments.length > 0 ? (
          <div
            className="text-muted-foreground mb-0.5 flex flex-wrap items-center gap-x-1 text-[11px]"
            onClick={(e) => e.stopPropagation()}>
            {segments.map((seg, i) => (
              <span className="contents" key={`${seg.href}-${i}`}>
                {i > 0 ? (
                  <span className="text-muted-foreground/50">/</span>
                ) : null}
                <Link
                  className="hover:text-foreground hover:underline truncate"
                  to={seg.href}>
                  {seg.label}
                </Link>
              </span>
            ))}
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <Link
            className="text-foreground hover:text-primary truncate text-sm font-semibold hover:underline"
            onClick={(e) => e.stopPropagation()}
            to={`/${src.entityType ?? 'entity'}/${fqn}`}>
            {name}
          </Link>
          {src.entityType ? (
            <Badge
              className="bg-muted text-muted-foreground rounded-md text-[10px] font-medium"
              variant="secondary">
              {entityTypeLabel(src.entityType)}
            </Badge>
          ) : null}
        </div>
        {src.description ? (
          <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
            {src.description}
          </p>
        ) : (
          <p className="text-muted-foreground/60 mt-1 text-xs italic">
            No description
          </p>
        )}
        <div className="text-muted-foreground/80 mt-2 flex items-center gap-3 text-[11px]">
          {src.owners?.length ? (
            <span className="truncate">
              {src.owners[0].displayName ?? src.owners[0].name}
            </span>
          ) : (
            <span>No owners</span>
          )}
          {src.tags?.length ? (
            <span className="truncate">
              {src.tags
                .slice(0, 2)
                .map((t) => t.tagFQN.split('.').pop())
                .filter(Boolean)
                .join(' · ')}
            </span>
          ) : null}
          {src.updatedAt ? <span>{relativeTime(src.updatedAt)}</span> : null}
        </div>
      </div>

      <ChevronRight className="text-muted-foreground mt-1 size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
    </div>
  );
}
