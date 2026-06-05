import { ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function ContractTab() {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border px-6 py-16 text-center">
      <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
        <ShieldCheck className="size-6" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">No data contract defined</p>
        <p className="text-muted-foreground max-w-sm text-xs">
          Define schema rules, SLAs, quality expectations and ownership for
          this asset so consumers can trust it.
        </p>
      </div>
      <Button className="mt-2" disabled size="sm">
        Create contract
      </Button>
    </div>
  );
}
