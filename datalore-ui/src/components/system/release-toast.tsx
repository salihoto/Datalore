import { ArrowRight, Rocket, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';

interface SystemVersion {
  revision?: string;
  timestamp?: number;
  version: string;
}

const DISMISS_KEY = 'datalore.releaseToast.dismissedVersion';

function readDismissed(): string | null {
  try {
    return localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function writeDismissed(version: string) {
  try {
    localStorage.setItem(DISMISS_KEY, version);
  } catch {
    /* ignore */
  }
}

export function ReleaseToast() {
  const { isAuthenticated } = useAuth();
  const [version, setVersion] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(() =>
    readDismissed()
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    async function load() {
      try {
        const v = await api<SystemVersion>('/api/v1/system/version');
        if (!cancelled) setVersion(v.version);
      } catch {
        if (!cancelled) setVersion(null);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!version || dismissed === version) return null;

  const handleDismiss = () => {
    setDismissed(version);
    writeDismissed(version);
  };

  return (
    <div
      className="bg-card pointer-events-auto fixed right-6 bottom-6 z-40 flex w-80 items-stretch overflow-hidden rounded-lg border shadow-lg"
      data-testid="release-toast">
      <div className="from-primary to-primary/80 flex w-24 shrink-0 items-center justify-center bg-gradient-to-br p-3 text-white">
        <div className="flex flex-col items-start gap-1">
          <Rocket className="size-5" />
          <span className="text-base font-semibold">v{version}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-1 px-4 py-3 pr-8">
        <p className="text-sm font-medium">We've just released a new update!</p>
        <a
          className="text-primary flex items-center gap-1 text-xs font-medium hover:underline"
          href={`https://github.com/open-metadata/OpenMetadata/releases/tag/${version}-release`}
          rel="noreferrer"
          target="_blank">
          Release Notes
          <ArrowRight className="size-3" />
        </a>
      </div>
      <button
        aria-label="Dismiss"
        className="text-muted-foreground hover:text-foreground absolute top-1.5 right-1.5 rounded p-1"
        onClick={handleDismiss}
        type="button">
        <X className="size-3.5" />
      </button>
    </div>
  );
}
