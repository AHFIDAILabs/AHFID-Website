'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, ApiError, getStoredUser, getToken, setToken, setUnauthorizedHandler, storeUser } from './api';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor';
}

interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  const clear = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  // Restore the session from the stored token on first load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const { data } = await api.get<{ user: AuthUser }>('/auth/me');
        if (!cancelled) { setUser(data.user); storeUser(data.user); }
      } catch (e) {
        if (cancelled) return;
        // Offline (no response at all): keep the session so the shell still opens. Any real rejection ends it.
        const stored = e instanceof ApiError && e.status === 0 ? getStoredUser<AuthUser>() : null;
        if (stored) setUser(stored);
        else clear();
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clear]);

  // Any 401 from the API ends the session and returns to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear();
      router.replace('/login');
    });
    return () => setUnauthorizedHandler(null);
  }, [clear, router]);

  // Route guard
  useEffect(() => {
    if (!ready) return;
    if (!user && pathname !== '/login') router.replace('/login');
    if (user && pathname === '/login') router.replace('/');
  }, [ready, user, pathname, router]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<{ user: AuthUser; token: string }>('/auth/login', { email, password }, true);
    setToken(data.token);
    storeUser(data.user);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', undefined, true);
    } catch {
      /* the session is cleared locally regardless */
    }
    clear();
    router.replace('/login');
  }, [clear, router]);

  const value = useMemo(
    () => ({ user, ready, isAdmin: user?.role === 'admin', login, logout }),
    [user, ready, login, logout],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
