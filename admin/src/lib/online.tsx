'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const OnlineCtx = createContext(true);

/** Tracks the browser's connection state. Writes are disabled while offline; the app has no offline editing. */
export function OnlineProvider({ children }: { children: React.ReactNode }) {
  // Start as online so server HTML and the first client render agree; the real value is read after mount.
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  return <OnlineCtx.Provider value={online}>{children}</OnlineCtx.Provider>;
}

export const useOnline = () => useContext(OnlineCtx);
