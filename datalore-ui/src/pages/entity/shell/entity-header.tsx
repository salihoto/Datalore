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

import { Badge } from '@/components/ui/badge';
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
import {
  getServiceIcon,
  getServiceLabel,
} from '@/lib/services/service-icons';
import { cn } from '@/lib/utils';
import { BaseEntity } from '@/pages/entity/api';

export function EntityHeader({
  copyText,
  entity,
  extraActions,
  isFollowing = false,
  onCopy,
  onDownvote,
  onFollow,
  onUpvote,
  subtitle,
}: {
  copyText?: string;
  entity: BaseEntity;
  extraActions?: ReactNode;
  isFollowing?: boolean;
  onCopy?: () => void;
  onDownvote?: () => void;
  onFollow?: () => void;
  onUpvote?: () => void;
  subtitle?: string;
}) {
  const icon = getServiceIcon(entity.serviceType ?? '');
  const name = entity.displayName ?? entity.name;
  const sourceUrl = entity.sourceUrl;
  const serviceLabel = entity.serviceType
    ? getServiceLabel(entity.serviceType)
    : null;

  return (
    <div className="flex flex-wrap items-start gap-3" data-testid="entity-header">
      {/* Icon */}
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

      {/* Title block */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-foreground truncate text-2xl font-semibold tracking-tight">
            {name}
          </h1>
          {copyText ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="text-muted-foreground hover:text-foreground size-7"
                  data-testid="copy-fqn"
                  onClick={onCopy}
                  size="icon"
                  variant="ghost">
                  <Copy className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy FQN</TooltipContent>
            </Tooltip>
          ) : null}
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

      {/* Right-side actions */}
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
          <Button asChild className="h-8 gap-1.5 text-xs" size="sm" variant="outline">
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
        {extraActions}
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
      <div className="hidden">
        <Badge>placeholder</Badge>
      </div>
    </div>
  );
}
