import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface SortOption {
  key: string;
  label: string;
}

interface WidgetCardProps {
  children: ReactNode;
  className?: string;
  icon?: ComponentType<{ className?: string }>;
  moreLink?: string;
  moreText?: string;
  onSortChange?: (key: string) => void;
  selectedSort?: string;
  sortOptions?: SortOption[];
  testId?: string;
  title: string;
  titleLink?: string;
}

export function WidgetCard({
  children,
  className,
  icon: Icon,
  moreLink,
  moreText = 'View more',
  onSortChange,
  selectedSort,
  sortOptions,
  testId,
  title,
  titleLink,
}: WidgetCardProps) {
  const titleNode = (
    <span className="truncate">{title}</span>
  );
  const titleContent = titleLink ? (
    <Link
      className="hover:text-foreground transition-colors"
      data-testid="widget-title"
      to={titleLink}>
      {titleNode}
    </Link>
  ) : (
    titleNode
  );

  const selectedSortLabel =
    sortOptions?.find((o) => o.key === selectedSort)?.label ?? '';

  return (
    <Card
      className={cn('flex h-full flex-col gap-0 overflow-hidden', className)}
      data-testid={testId}>
      <CardHeader className="flex flex-row items-center gap-2 pb-3">
        <CardTitle className="flex flex-1 items-center gap-2 truncate text-sm font-semibold">
          {Icon ? (
            <Icon className="text-muted-foreground size-4 shrink-0" />
          ) : null}
          {titleContent}
        </CardTitle>

        {sortOptions && selectedSort && onSortChange ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="text-muted-foreground hover:text-foreground h-7 gap-1 px-2 text-xs"
                data-testid="widget-sort-by-dropdown"
                size="sm"
                variant="ghost">
                {selectedSortLabel}
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {sortOptions.map((opt) => (
                <DropdownMenuItem
                  data-testid={`sort-by-${opt.key}`}
                  key={opt.key}
                  onSelect={() => onSortChange(opt.key)}>
                  <Check
                    className={cn(
                      'size-3.5',
                      opt.key === selectedSort ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col overflow-hidden">
        {children}
      </CardContent>

      {moreLink ? (
        <div className="border-t" data-testid="widget-footer">
          <Button
            asChild
            className="text-primary h-9 w-full justify-center gap-1.5 rounded-none text-xs font-medium"
            variant="ghost">
            <Link data-testid="widget-footer-view-more" to={moreLink}>
              {moreText}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export function WidgetEmpty({ message }: { message: string }) {
  return (
    <div className="text-muted-foreground flex flex-1 items-center justify-center px-4 py-6 text-center text-xs">
      {message}
    </div>
  );
}

interface EmptyStateProps {
  body: string;
  cta?: { label: string; onClick?: () => void; to?: string };
  icon?: ComponentType<{ className?: string }>;
  title: string;
}

export function WidgetEmptyState({ body, cta, icon: Icon, title }: EmptyStateProps) {
  const ctaButton = cta ? (
    cta.to ? (
      <Button asChild className="mt-2" size="sm">
        <Link to={cta.to}>{cta.label}</Link>
      </Button>
    ) : (
      <Button className="mt-2" onClick={cta.onClick} size="sm">
        {cta.label}
      </Button>
    )
  ) : null;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-4 text-center">
      {Icon ? (
        <div className="bg-muted flex size-10 items-center justify-center rounded-full">
          <Icon className="text-muted-foreground size-5" />
        </div>
      ) : null}
      <p className="text-sm font-medium">{title}</p>
      <p className="text-muted-foreground max-w-[12rem] text-xs">{body}</p>
      {ctaButton}
    </div>
  );
}

export function WidgetSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="flex flex-1 flex-col gap-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <li className="flex items-center gap-3" key={i}>
          <div className="bg-muted size-7 shrink-0 animate-pulse rounded-md" />
          <div className="flex-1 space-y-1.5">
            <div className="bg-muted h-2.5 w-3/5 animate-pulse rounded" />
            <div className="bg-muted h-2 w-2/5 animate-pulse rounded" />
          </div>
        </li>
      ))}
    </ul>
  );
}
