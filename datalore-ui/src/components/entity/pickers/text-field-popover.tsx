import { ReactNode, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface Props {
  children: ReactNode;
  description?: string;
  initialValue?: string;
  onSave: (value: string | null) => Promise<void> | void;
  placeholder?: string;
  popoverAlign?: 'start' | 'center' | 'end';
  popoverWidth?: string;
  title: string;
}

export function TextFieldPopover({
  children,
  description,
  initialValue,
  onSave,
  placeholder,
  popoverAlign = 'start',
  popoverWidth = 'w-80',
  title,
}: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initialValue ?? '');
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (open) setValue(initialValue ?? '');
  }, [open, initialValue]);

  const handleSave = async () => {
    setWorking(true);
    try {
      const trimmed = value.trim();
      await onSave(trimmed.length > 0 ? trimmed : null);
      setOpen(false);
    } catch {
      /* surfaced upstream */
    } finally {
      setWorking(false);
    }
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align={popoverAlign} className={cn('p-3', popoverWidth)}>
        <p className="text-sm font-semibold">{title}</p>
        {description ? (
          <p className="text-muted-foreground mt-1 text-xs">{description}</p>
        ) : null}
        <Input
          className="mt-3 h-8 text-sm"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSave();
          }}
          placeholder={placeholder}
          value={value}
        />
        <div className="mt-3 flex items-center justify-end gap-1">
          <Button
            disabled={working}
            onClick={() => setOpen(false)}
            size="sm"
            variant="ghost">
            Cancel
          </Button>
          <Button disabled={working} onClick={handleSave} size="sm">
            {working ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
