const TOKEN_KEY = 'datalore.token';
const USER_KEY = 'datalore.user';

export interface CurrentUser {
  email: string;
  isAdmin?: boolean;
  name: string;
}

export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function readUser(): CurrentUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);

    return raw ? (JSON.parse(raw) as CurrentUser) : null;
  } catch {
    return null;
  }
}

export function writeUser(user: CurrentUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
