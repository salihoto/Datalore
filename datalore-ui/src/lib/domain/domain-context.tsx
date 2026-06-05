import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { Domain, listDomains } from '@/lib/api/domains';
import { useAuth } from '@/lib/auth/auth-context';

const STORAGE_KEY = 'datalore.activeDomain';
export const ALL_DOMAINS_VALUE = '__all__';

interface DomainState {
  activeDomain: string;
  domains: Domain[];
  loading: boolean;
  setActiveDomain: (key: string) => void;
}

const DomainContext = createContext<DomainState | null>(null);

function readStoredDomain(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ALL_DOMAINS_VALUE;
  } catch {
    return ALL_DOMAINS_VALUE;
  }
}

export function DomainProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeDomain, setActiveDomainState] = useState<string>(() =>
    readStoredDomain()
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setDomains([]);

      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await listDomains();
        if (!cancelled) setDomains(res.data ?? []);
      } catch {
        if (!cancelled) setDomains([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const setActiveDomain = useCallback((key: string) => {
    setActiveDomainState(key);
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<DomainState>(
    () => ({ activeDomain, domains, loading, setActiveDomain }),
    [activeDomain, domains, loading, setActiveDomain]
  );

  return (
    <DomainContext.Provider value={value}>{children}</DomainContext.Provider>
  );
}

export function useDomain() {
  const ctx = useContext(DomainContext);

  if (!ctx) throw new Error('useDomain must be used within DomainProvider');

  return ctx;
}
