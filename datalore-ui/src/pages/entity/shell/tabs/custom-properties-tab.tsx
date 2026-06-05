import { Pencil, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/client';

interface CustomPropertyDef {
  description?: string;
  displayName?: string;
  name: string;
  propertyType: { name: string };
}

interface MetadataType {
  customProperties?: CustomPropertyDef[];
}

export function CustomPropertiesTab({
  entityExtension,
  entityType,
}: {
  entityExtension?: Record<string, unknown> | null;
  entityType: string;
}) {
  const [defs, setDefs] = useState<CustomPropertyDef[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await api<MetadataType>(
          `/api/v1/metadata/types/name/${entityType}?fields=customProperties`
        );
        if (!cancelled) setDefs(res.customProperties ?? []);
      } catch {
        if (!cancelled) setDefs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [entityType]);

  if (loading) {
    return <div className="bg-muted h-48 animate-pulse rounded-xl" />;
  }

  if (defs.length === 0) {
    return (
      <div className="bg-card text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-xl border px-6 py-12 text-center">
        <div className="bg-muted flex size-10 items-center justify-center rounded-full">
          <Sparkles className="size-5" />
        </div>
        <p className="text-sm font-medium">No custom properties defined</p>
        <p className="max-w-sm text-xs">
          Add custom properties to the {entityType} schema in admin settings to
          start tagging entities with type-specific metadata.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/30 text-muted-foreground text-left text-xs font-medium uppercase tracking-wide">
            <th className="border-b px-4 py-2.5">Name</th>
            <th className="border-b px-4 py-2.5 w-32">Type</th>
            <th className="border-b px-4 py-2.5">Value</th>
            <th className="border-b px-4 py-2.5 w-12" />
          </tr>
        </thead>
        <tbody>
          {defs.map((d) => {
            const value = entityExtension?.[d.name];

            return (
              <tr className="hover:bg-accent/30" key={d.name}>
                <td className="border-b px-4 py-2.5">
                  <div className="text-foreground text-sm font-medium">
                    {d.displayName ?? d.name}
                  </div>
                  {d.description ? (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {d.description}
                    </p>
                  ) : null}
                </td>
                <td className="border-b px-4 py-2.5">
                  <code className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[11px]">
                    {d.propertyType?.name}
                  </code>
                </td>
                <td className="border-b px-4 py-2.5">
                  {value === undefined || value === null ? (
                    <span className="text-muted-foreground/70 text-xs italic">
                      No value
                    </span>
                  ) : (
                    <span className="text-foreground text-sm">
                      {typeof value === 'object'
                        ? JSON.stringify(value)
                        : String(value)}
                    </span>
                  )}
                </td>
                <td className="border-b px-4 py-2.5">
                  <Button
                    className="text-muted-foreground hover:text-foreground size-7"
                    size="icon"
                    variant="ghost">
                    <Pencil className="size-3.5" />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
