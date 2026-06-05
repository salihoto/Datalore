import { Plus } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';

export const PlusTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ ...props }, ref) => (
  <Button
    className="text-muted-foreground hover:text-foreground size-6"
    ref={ref}
    size="icon"
    variant="ghost"
    {...props}>
    <Plus className="size-3.5" />
  </Button>
));
PlusTrigger.displayName = 'PlusTrigger';
