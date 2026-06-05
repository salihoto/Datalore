import { Award, Building2, FileText, Layers, Tag, User } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import { cn } from '@/lib/utils';
import { SearchHit } from '@/pages/my-data/api';

type Tab = 'overview' | 'schema' | 'custom';

const TABS: Array<{ icon: typeof FileText; key: Tab; label: string }> = [
  { key: 'overview', label: 'Overview', icon: FileText },
  { key: 'schema', label: 'Schema', icon: Layers },
  { key: 'custom', label: 'Custom Property', icon: Award },
];

function Section({
  children,
  empty,
  icon: Icon,
  title,
}: {
  children?: React.ReactNode;
  empty?: string;
  icon: typeof FileText;
  title: string;
}) {
  return (
    <section className="border-b px-5 py-4">
      <div className="text-muted-foreground mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider">
        <Icon className="size-3" />
        {title}
      </div>
      {children ?? (
        <p className="text-muted-foreground/70 text-xs italic">{empty}</p>
      )}
    </section>
  );
}

export function AssetPreview({
  hit,
  onClose,
}: {
  hit: SearchHit | null;
  onClose?: () => void;
}) {
  const [tab, setTab] = useState<Tab>('overview');

  if (!hit) {
    return (
      <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <div className="bg-muted flex size-10 items-center justify-center rounded-full">
          <FileText className="text-muted-foreground/60 size-4" />
        </div>
        <p className="text-sm font-medium">Select an asset</p>
        <p className="max-w-[14rem] text-xs">
          Click any card to see its overview, schema, and custom properties
          here.
        </p>
      </div>
    );
  }

  const src = hit._source;
  const serviceType = src.serviceType ?? '';
  const icon = getServiceIcon(serviceType);
  const name = src.displayName ?? src.name ?? hit._id;
  const fqn = src.fullyQualifiedName ?? '';
  const path = fqn.split('.').slice(0, -1).join(' / ');

  return (
    <div className="flex h-full" data-testid="asset-preview">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-card flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1.5">
              {icon ? (
                <img
                  alt={getServiceLabel(serviceType)}
                  className="size-full object-contain"
                  src={icon}
                />
              ) : (
                <FileText className="text-muted-foreground size-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              {path ? (
                <p className="text-muted-foreground truncate text-[11px]">
                  {path}
                </p>
              ) : null}
              <p className="truncate text-sm font-semibold">{name}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === 'overview' ? (
            <>
              <Section icon={FileText} title="Description">
                {src.description ? (
                  <p className="text-sm leading-relaxed">{src.description}</p>
                ) : (
                  <p className="text-muted-foreground/70 text-xs italic">
                    No description added
                  </p>
                )}
              </Section>

              <Section icon={Layers} title="Overview">
                <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-2 text-xs">
                  {src.entityType ? (
                    <>
                      <dt className="text-muted-foreground">Type</dt>
                      <dd className="font-medium">{src.entityType}</dd>
                    </>
                  ) : null}
                  {serviceType ? (
                    <>
                      <dt className="text-muted-foreground">Service</dt>
                      <dd className="font-medium">
                        {getServiceLabel(serviceType)}
                      </dd>
                    </>
                  ) : null}
                  {fqn ? (
                    <>
                      <dt className="text-muted-foreground">FQN</dt>
                      <dd className="truncate font-mono text-[11px]">{fqn}</dd>
                    </>
                  ) : null}
                </dl>
              </Section>

              <Section
                empty="No owners assigned"
                icon={User}
                title="Owners">
                {src.owners?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {src.owners.map((o) => (
                      <Badge
                        className="rounded-md text-xs font-normal"
                        key={o.id}
                        variant="secondary">
                        {o.displayName ?? o.name}
                      </Badge>
                    ))}
                  </div>
                ) : undefined}
              </Section>

              <Section
                empty="No domains assigned"
                icon={Building2}
                title="Domains"
              />

              <Section
                empty="No tier assigned"
                icon={Award}
                title="Tier"
              />

              <Section
                empty="No tags applied"
                icon={Tag}
                title="Tags">
                {src.tags?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {src.tags.map((t) => (
                      <Badge
                        className="rounded-md text-xs font-normal"
                        key={t.tagFQN}
                        variant="outline">
                        {t.tagFQN}
                      </Badge>
                    ))}
                  </div>
                ) : undefined}
              </Section>
            </>
          ) : tab === 'schema' ? (
            <div className="text-muted-foreground p-8 text-center text-xs">
              Schema view coming soon.
            </div>
          ) : (
            <div className="text-muted-foreground p-8 text-center text-xs">
              No custom properties.
            </div>
          )}
        </div>
      </div>

      <div className="bg-muted/20 flex w-12 shrink-0 flex-col items-center gap-1 border-l py-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;

          return (
            <button
              aria-label={t.label}
              className={cn(
                'flex size-9 items-center justify-center rounded-lg transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
              key={t.key}
              onClick={() => setTab(t.key)}
              title={t.label}
              type="button">
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
