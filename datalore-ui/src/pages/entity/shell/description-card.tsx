import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { RichTextEditor } from '@/components/ui/rich-text-editor';

interface Props {
  description?: string;
  onSave?: (description: string) => Promise<void> | void;
}

export function DescriptionCard({ description, onSave }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(description ?? '');
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (open) setDraft(description ?? '');
  }, [open, description]);

  const handleSave = async () => {
    if (!onSave) return;
    setWorking(true);
    try {
      await onSave(draft);
      setOpen(false);
    } catch {
      /* surfaced upstream */
    } finally {
      setWorking(false);
    }
  };

  return (
    <section
      className="bg-card flex flex-col gap-2 rounded-xl border px-5 py-4"
      data-testid="asset-description-container">
      <header className="flex items-center gap-1.5">
        <h2 className="text-sm font-semibold">Description</h2>
        {onSave ? (
          <Dialog onOpenChange={setOpen} open={open}>
            <DialogTrigger asChild>
              <Button
                className="text-muted-foreground hover:text-foreground size-6"
                data-testid="edit-description"
                size="icon"
                variant="ghost">
                <Pencil className="size-3.5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
              <DialogHeader>
                <DialogTitle>Edit description</DialogTitle>
              </DialogHeader>
              <RichTextEditor
                minHeight="280px"
                onChange={setDraft}
                placeholder="Write a description… Markdown shortcuts work."
                value={draft}
              />
              <DialogFooter>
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
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </header>
      {description ? (
        <RichTextEditor editable={false} value={description} />
      ) : (
        <p className="text-muted-foreground/70 text-sm italic">
          No description added
        </p>
      )}
    </section>
  );
}
