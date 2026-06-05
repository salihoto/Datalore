import { ExternalLink, Pencil, X } from 'lucide-react';
import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { DomainTreePicker } from '@/components/entity/pickers/domain-tree-picker';
import { OwnerPicker } from '@/components/entity/pickers/owner-picker';
import { PlusTrigger } from '@/components/entity/pickers/plus-trigger';
import { TagListPicker } from '@/components/entity/pickers/tag-list-picker';
import { TagPicker } from '@/components/entity/pickers/tag-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import type { LineageEntity } from '@/lib/api/lineage';
import {
  fetchEntityByFqn,
  getEntityApiPath,
} from '@/lib/entity/entity-api-path';
import { EntityProvider } from '@/lib/entity/entity-context';
import {
  getEntityRoute,
  getEntityTypeIcon,
  getEntityTypeLabel,
} from '@/lib/entity/entity-icons';
import { useEntityActions } from '@/lib/entity/use-entity-actions';
import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import type { BaseEntity, EntityRef, TagLabel } from '@/pages/entity/api';

const TIER_PREFIX = 'Tier.';

function joinNames(refs?: EntityRef[]): string | null {
  if (!refs?.length) return null;

  return refs.map((r) => r.displayName ?? r.name).join(', ');
}

function splitTags(tags?: TagLabel[]) {
  const classification: TagLabel[] = [];
  const glossary: TagLabel[] = [];
  let tier: TagLabel | undefined;
  for (const t of tags ?? []) {
    if (t.tagFQN.startsWith(TIER_PREFIX)) tier = t;
    else if (t.source === 'Glossary') glossary.push(t);
    else classification.push(t);
  }

  return { classification, glossary, tier };
}

interface ClickableFieldProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value'> {
  label: string;
  value: React.ReactNode;
}

/**
 * Click target for the picker triggers. Must use forwardRef so Radix's
 * `asChild` Slot can pass its ref down — otherwise click handlers never wire
 * up and the picker silently fails to open (the canonical React-18 + Radix
 * gotcha captured in memory).
 */
const ClickableField = React.forwardRef<HTMLButtonElement, ClickableFieldProps>(
  ({ label, value, ...rest }, ref) => (
    <button
      className="group/edit flex w-full flex-col items-start gap-1 rounded-md px-1 py-1 text-left hover:bg-accent/50"
      ref={ref}
      type="button"
      {...rest}>
      <span className="text-muted-foreground flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider">
        {label}
        <Pencil className="text-muted-foreground/60 size-3 opacity-0 transition-opacity group-hover/edit:opacity-100" />
      </span>
      <span className="text-foreground w-full text-sm">{value}</span>
    </button>
  )
);
ClickableField.displayName = 'ClickableField';

function StaticField({
  action,
  label,
  value,
}: {
  action?: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 px-1 py-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">
          {label}
        </span>
        {action}
      </div>
      <div className="text-foreground text-sm">{value}</div>
    </div>
  );
}

interface EditorBodyProps {
  entity: BaseEntity;
  entityType: string;
  onChange: React.Dispatch<React.SetStateAction<BaseEntity | null>>;
}

function DrawerEditorBody({ entity, entityType, onChange }: EditorBodyProps) {
  const apiPath = getEntityApiPath(entityType) ?? entityType;
  const actions = useEntityActions(apiPath, entity, onChange);

  const [descOpen, setDescOpen] = useState(false);
  const [descDraft, setDescDraft] = useState(entity.description ?? '');
  const [descSaving, setDescSaving] = useState(false);

  useEffect(() => {
    if (descOpen) setDescDraft(entity.description ?? '');
  }, [descOpen, entity.description]);

  const split = useMemo(() => splitTags(entity.tags), [entity.tags]);
  const ownersLabel = joinNames(entity.owners);
  const domainsLabel = joinNames(entity.domains);
  const tierLabel = split.tier?.tagFQN?.split('.').slice(-1)[0] ?? null;
  const certLabel =
    entity.certification?.tagLabel?.tagFQN?.split('.').slice(-1)[0] ?? null;

  const handleDescSave = async () => {
    setDescSaving(true);
    try {
      await actions.saveDescription(descDraft);
      setDescOpen(false);
    } finally {
      setDescSaving(false);
    }
  };

  return (
    <EntityProvider actions={actions} data={entity} entityType={apiPath}>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        <StaticField
          action={
            <Button
              className="text-muted-foreground hover:text-foreground size-5"
              data-testid="drawer-edit-description"
              onClick={() => setDescOpen(true)}
              size="icon"
              variant="ghost">
              <Pencil className="size-3" />
            </Button>
          }
          label="Description"
          value={
            entity.description ? (
              <p className="text-foreground line-clamp-4 leading-relaxed">
                {entity.description}
              </p>
            ) : (
              <span className="text-muted-foreground/70 italic">
                No description added
              </span>
            )
          }
        />

        <Dialog onOpenChange={setDescOpen} open={descOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit description</DialogTitle>
            </DialogHeader>
            <RichTextEditor
              minHeight="240px"
              onChange={setDescDraft}
              placeholder="Write a description… Markdown shortcuts work."
              value={descDraft}
            />
            <DialogFooter>
              <Button
                disabled={descSaving}
                onClick={() => setDescOpen(false)}
                size="sm"
                variant="ghost">
                Cancel
              </Button>
              <Button disabled={descSaving} onClick={handleDescSave} size="sm">
                {descSaving ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <StaticField
          label="Type"
          value={
            <Badge className="text-[10px] font-normal" variant="outline">
              {getEntityTypeLabel(entityType)}
            </Badge>
          }
        />

        {entity.serviceType ? (
          <StaticField
            label="Service Type"
            value={getServiceLabel(entity.serviceType)}
          />
        ) : null}

        <OwnerPicker
          onSave={actions.saveOwner}
          selected={entity.owners?.[0]}
          title="Owners">
          <ClickableField
            label="Owners"
            value={
              ownersLabel ?? (
                <span className="text-muted-foreground/70 italic">
                  No owners assigned
                </span>
              )
            }
          />
        </OwnerPicker>

        <DomainTreePicker
          onSave={actions.saveDomain}
          selected={entity.domains?.[0]}
          title="Domain">
          <ClickableField
            label="Domain"
            value={
              domainsLabel ?? (
                <span className="text-muted-foreground/70 italic">
                  No domain set
                </span>
              )
            }
          />
        </DomainTreePicker>

        <TagListPicker
          classification="Tier"
          description="Tier classifies the criticality of this asset."
          onSave={actions.saveTier}
          selectedFqn={split.tier?.tagFQN}
          title="Tier">
          <ClickableField
            label="Tier"
            value={
              tierLabel ?? (
                <span className="text-muted-foreground/70 italic">
                  No tier assigned
                </span>
              )
            }
          />
        </TagListPicker>

        <TagListPicker
          classification="Certification"
          description="Certify the data asset quality."
          onSave={actions.saveCertification}
          selectedFqn={entity.certification?.tagLabel?.tagFQN}
          title="Certification">
          <ClickableField
            label="Certification"
            value={
              certLabel ?? (
                <span className="text-muted-foreground/70 italic">
                  No certification
                </span>
              )
            }
          />
        </TagListPicker>

        <StaticField
          action={
            <TagPicker
              excludeFqnPrefixes={['Certification.', 'Tier.']}
              onSave={actions.saveTags}
              selected={split.classification}
              source="Classification"
              title="Tags">
              <PlusTrigger />
            </TagPicker>
          }
          label="Tags"
          value={
            split.classification.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {split.classification.map((t) => (
                  <Badge
                    className="text-[10px] font-normal"
                    key={t.tagFQN}
                    variant="secondary">
                    {t.tagFQN}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground/70 italic">
                No tags assigned
              </span>
            )
          }
        />

        <StaticField
          action={
            <TagPicker
              onSave={actions.saveGlossaryTerms}
              selected={split.glossary}
              source="Glossary"
              title="Glossary Term">
              <PlusTrigger />
            </TagPicker>
          }
          label="Glossary Terms"
          value={
            split.glossary.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {split.glossary.map((t) => (
                  <Badge
                    className="text-[10px] font-normal"
                    key={t.tagFQN}
                    variant="secondary">
                    {t.tagFQN}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground/70 italic">
                No glossary terms assigned
              </span>
            )
          }
        />
      </div>
    </EntityProvider>
  );
}

interface Props {
  entity: LineageEntity | null;
  onClose: () => void;
}

export function LineageNodeDrawer({ entity, onClose }: Props) {
  const [full, setFull] = useState<BaseEntity | null>(null);
  const [loading, setLoading] = useState(false);

  const entityType = entity?.entityType ?? entity?.type;
  const fqn = entity?.fullyQualifiedName;

  useEffect(() => {
    if (!entity || !entityType || !fqn) {
      setFull(null);

      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchEntityByFqn(entityType, fqn)
      .then((res) => {
        if (!cancelled) setFull(res);
      })
      .catch(() => {
        if (!cancelled) setFull(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [entityType, fqn, entity]);

  if (!entity) return null;

  const route = getEntityRoute(entityType);
  const icon = entity.serviceType ? getServiceIcon(entity.serviceType) : null;
  const Fallback = getEntityTypeIcon(entityType);
  const label = entity.displayName ?? entity.name;

  return (
    <aside
      className="bg-background absolute inset-y-0 right-0 z-10 flex w-[400px] flex-col border-l shadow-lg"
      data-testid="lineage-entity-panel">
      <header className="flex items-start justify-between gap-2 border-b px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex size-7 shrink-0 items-center justify-center">
            {icon ? (
              <img alt="" className="size-full object-contain" src={icon} />
            ) : (
              <Fallback className="text-muted-foreground size-4" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            {route ? (
              <Link
                className="text-foreground hover:text-primary truncate text-sm font-semibold transition-colors"
                to={`${route}/${encodeURIComponent(entity.fullyQualifiedName)}`}>
                {label}
              </Link>
            ) : (
              <span className="text-foreground truncate text-sm font-semibold">
                {label}
              </span>
            )}
            <span className="text-muted-foreground truncate text-[11px]">
              {entity.fullyQualifiedName}
            </span>
          </div>
        </div>
        <Button
          className="size-6 shrink-0"
          data-testid="drawer-close-icon"
          onClick={onClose}
          size="icon"
          variant="ghost">
          <X className="size-3.5" />
        </Button>
      </header>

      {loading && !full ? (
        <div className="text-muted-foreground flex flex-1 items-center justify-center px-4 py-12 text-xs">
          Loading…
        </div>
      ) : full && entityType ? (
        <DrawerEditorBody
          entity={full}
          entityType={entityType}
          onChange={setFull}
        />
      ) : (
        <div className="text-muted-foreground/70 flex flex-1 items-center justify-center px-4 py-12 text-xs">
          This entity type doesn't expose edit fields yet.
        </div>
      )}

      {route ? (
        <footer className="border-t px-4 py-3">
          <Button
            asChild
            className="w-full gap-1.5"
            data-testid="lineage-open-entity"
            size="sm"
            variant="outline">
            <Link to={`${route}/${encodeURIComponent(entity.fullyQualifiedName)}`}>
              <ExternalLink className="size-3.5" />
              Open full page
            </Link>
          </Button>
        </footer>
      ) : null}
    </aside>
  );
}
