import { Sparkles } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

export function PlaceholderPage({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{label}</h1>
        <p className="text-muted-foreground text-sm">
          We&apos;ll migrate the existing OpenMetadata page under this shell.
        </p>
      </header>
      <Card>
        <CardContent className="flex h-80 flex-col items-center justify-center gap-2 text-center">
          <div className="bg-muted flex size-10 items-center justify-center rounded-md">
            <Sparkles className="text-muted-foreground size-5" />
          </div>
          <p className="text-sm font-medium">Coming soon</p>
          <p className="text-muted-foreground max-w-sm text-xs">
            This section will be wired up next. Backend endpoints are already
            served from{' '}
            <code className="bg-muted rounded px-1 text-[11px]">
              localhost:8585
            </code>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
