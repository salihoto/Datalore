import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { api } from '@/lib/api/client';

import {
  clearToken,
  readToken,
  readUser,
  writeToken,
  writeUser,
  type CurrentUser,
} from './storage';

interface LoginResponse {
  accessToken: string;
  expiryDuration?: number;
  refreshToken?: string;
  tokenType?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  token: string | null;
  user: CurrentUser | null;
}

const AuthContext = createContext<AuthState | null>(null);

interface JwtPayload {
  email?: string;
  preferred_username?: string;
  roles?: string[];
  username?: string;
}

function decodeJwt(token: string): JwtPayload | null {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));

    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

function userFromToken(token: string): CurrentUser {
  const payload = decodeJwt(token);
  const username = payload?.preferred_username ?? payload?.username ?? 'user';

  return {
    email: payload?.email ?? `${username}@unknown`,
    isAdmin: payload?.roles?.includes('Admin') ?? false,
    name: username,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readToken());
  const [user, setUser] = useState<CurrentUser | null>(() => readUser());

  const login = useCallback(async (email: string, password: string) => {
    const response = await api<LoginResponse>('/api/v1/users/login', {
      body: { email, password: btoa(password) },
      method: 'POST',
    });
    const nextUser = userFromToken(response.accessToken);
    writeToken(response.accessToken);
    writeUser(nextUser);
    setToken(response.accessToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      isAuthenticated: Boolean(token),
      login,
      logout,
      token,
      user,
    }),
    [token, user, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) throw new Error('useAuth must be used within AuthProvider');

  return ctx;
}
