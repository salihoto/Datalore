import {
  Copy,
  ExternalLink,
  GitBranch,
  Heart,
  MoreVertical,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { ReactNode } from 'react';

import { DomainTreePicker } from '@/components/entity/pickers/domain-tree-picker';
import { OwnerPicker } from '@/components/entity/pickers/owner-picker';
import { TagListPicker } from '@/components/entity/pickers/tag-list-picker';
import { TextFieldPopover } from '@/components/entity/pickers/text-field-popover';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useEntity } from '@/lib/entity/entity-context';
import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import { cn } from '@/lib/utils';
import { BaseEntity, EntityRef, TagLabel } from '@/pages/entity/api';
import { MetadataPill, MetadataPills } from '@/pages/entity/shell/metadata-pills';

const TIER_PREFIX = 'Tier.';

function joinNames(refs?: EntityRef[]): string | null {
  if (!refs?.length) return null;

  return refs.map((r) => r.displayName ?? r.name).join(', ');
}

function tierFromTags(tags?: TagLabel[]): TagLabel | undefined {
  return tags?.find((t) => t.tagFQN.startsWith(TIER_PREFIX));
}

function tierLabelText(tags?: TagLabel[]): string | null {
  const fqn = tierFromTags(tags)?.tagFQN;

  return fqn?.split('.').slice(-1)[0] ?? null;
}

function certificationLabelText(entity: BaseEntity): string | null {
  const fqn = entity.certification?.tagLabel?.tagFQN;

  return fqn ? fqn.split('.').slice(-1)[0] : null;
}

interface Props {
  extraPills?: ReactNode;
  isFollowing?: boolean;
  onCopyFqn?: () => void;
  onDownvote?: () => void;
  onFollow?: () => void;
  onUpvote?: () => void;
  /** Default true. Hide for governance entities (Domain itself). */
  showCertification?: boolean;
  /** Default true. Hide for governance entities. */
  showDomain?: boolean;
  /** Default true. Hide for governance entities (no Tier on Domain/DataProduct). */
  showOwners?: boolean;
  /** Set when the entity's schema includes retentionPeriod (Table, Database). */
  showRetention?: boolean;
  /** Default true. Hide for governance entities. */
  showTier?: boolean;
  subtitle?: string;
}

export function DataAssetHeader({
  extraPills,
  isFollowing = false,
  onCopyFqn,
  onDownvote,
  onFollow,
  onUpvote,
  showCertification = true,
  showDomain = true,
  showOwners = true,
  showRetention = false,
  showTier = true,
  subtitle,
}: Props) {
  const { actions, data: entity } = useEntity<
    BaseEntity & { retentionPeriod?: string }
  >();

  const icon = getServiceIcon(entity.serviceType ?? '');
  const name = entity.displayName ?? entity.name;
  const sourceUrl = entity.sourceUrl;
  const serviceLabel = entity.serviceType
    ? getServiceLabel(entity.serviceType)
    : null;

  const tier = tierFromTags(entity.tags);
  const retention = entity.retentionPeriod;

  return (
    <div className="flex flex-col gap-4">
      {/* Title row */}
      <div
        className="flex flex-wrap items-start gap-3"
        data-testid="entity-header">
        <div className="bg-card flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border p-2">
          {icon ? (
            <img
              alt={serviceLabel ?? ''}
              className="size-full object-contain"
              src={icon}
            />
          ) : (
            <div className="bg-muted text-muted-foreground flex size-full items-center justify-center rounded-md text-sm font-semibold">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground truncate text-2xl font-semibold tracking-tight">
              {name}
            </h1>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="text-muted-foreground hover:text-foreground size-7"
                  data-testid="copy-fqn"
                  onClick={onCopyFqn}
                  size="icon"
                  variant="ghost">
                  <Copy className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy FQN</TooltipContent>
            </Tooltip>
            <Button
              className={cn(
                'h-7 gap-1.5 rounded-full px-3 text-xs font-medium',
                isFollowing && 'bg-primary/10 text-primary'
              )}
              data-testid="entity-follow-button"
              onClick={onFollow}
              size="sm"
              variant={isFollowing ? 'secondary' : 'outline'}>
              <Heart
                className={cn('size-3.5', isFollowing && 'fill-current')}
              />
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          </div>
          {subtitle ? (
            <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                className="h-8 gap-1 px-2.5 text-xs"
                data-testid="up-vote-btn"
                onClick={onUpvote}
                size="sm"
                variant="outline">
                <ThumbsUp className="size-3.5" />
                {entity.votes?.upVotes ?? 0}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Upvote</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                className="h-8 gap-1 px-2.5 text-xs"
                data-testid="down-vote-btn"
                onClick={onDownvote}
                size="sm"
                variant="outline">
                <ThumbsDown className="size-3.5" />
                {entity.votes?.downVotes ?? 0}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Downvote</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                className="h-8 gap-1 px-2.5 text-xs"
                data-testid="version-button"
                size="sm"
                variant="outline">
                <GitBranch className="size-3.5" />
                {entity.version?.toFixed(1) ?? '0.1'}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Version history</TooltipContent>
          </Tooltip>
          {sourceUrl ? (
            <Button
              asChild
              className="h-8 gap-1.5 text-xs"
              size="sm"
              variant="outline">
              <a
                data-testid="source-url-button"
                href={sourceUrl}
                rel="noreferrer"
                target="_blank">
                <ExternalLink className="size-3.5" />
                View in {serviceLabel ?? 'Source'}
              </a>
            </Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="size-8"
                data-testid="manage-button"
                size="icon"
                variant="outline">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem disabled>Announcement</DropdownMenuItem>
              <DropdownMenuItem disabled>Rename</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled variant="destructive">
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Pill bar */}
      <MetadataPills>
        {showDomain ? (
          <DomainTreePicker
            onSave={actions.saveDomain}
            selected={entity.domains?.[0]}
            title="Domain">
            <MetadataPill label="Domain" value={joinNames(entity.domains)} />
          </DomainTreePicker>
        ) : null}
        {showOwners ? (
          <OwnerPicker
            onSave={actions.saveOwner}
            selected={entity.owners?.[0]}
            title="Owners">
            <MetadataPill label="Owners" value={joinNames(entity.owners)} />
          </OwnerPicker>
        ) : null}
        {showTier ? (
          <TagListPicker
            classification="Tier"
            description="Tier classifies the criticality of this asset."
            onSave={actions.saveTier}
            selectedFqn={tier?.tagFQN}
            title="Tier">
            <MetadataPill label="Tier" value={tierLabelText(entity.tags)} />
          </TagListPicker>
        ) : null}
        {showCertification ? (
          <TagListPicker
            classification="Certification"
            description="Certify the data asset quality."
            onSave={actions.saveCertification}
            selectedFqn={entity.certification?.tagLabel?.tagFQN}
            title="Certification">
            <MetadataPill
              label="Certification"
              value={certificationLabelText(entity)}
            />
          </TagListPicker>
        ) : null}
        {showRetention ? (
          <TextFieldPopover
            description="ISO-8601 duration (e.g. P30D for 30 days, P1Y for 1 year)."
            initialValue={retention}
            onSave={actions.saveRetentionPeriod}
            placeholder="P30D"
            title="Retention Period">
            <MetadataPill label="Retention Period" value={retention} />
          </TextFieldPopover>
        ) : null}
        {extraPills}
      </MetadataPills>
    </div>
  );
}
