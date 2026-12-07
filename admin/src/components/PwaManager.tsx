'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useOnline } from '@/lib/online';
import { Button, useDirtyFlag } from './ui/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaState {
  /** The browser offered an install prompt and the app is not installed. */
  canInstall: boolean;
  /** iOS Safari has no install prompt; show the Add to Home Screen hint instead. */
  showIosHint: boolean;
  install: () => Promise<void>;
}
const PwaCtx = createContext<PwaState>({ canInstall: false, showIosHint: false, install: async () => undefined });
export const usePwa = () => useContext(PwaCtx);

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const { isDirty } = useDirtyFlag();
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const reloadRequested = useRef(false);

  // Install prompt. The event can fire before any menu mounts, so it is captured here at the root.
  useEffect(() => {
    setInstalled(isStandalone());
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setPrompt(null); setInstalled(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Service worker: production only, over HTTPS or localhost.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    if (!secure) return;

    let registration: ServiceWorkerRegistration | undefined;
    const watch = (r: ServiceWorkerRegistration) => {
      // A waiting worker only counts as an update when a previous worker already controls this page.
      if (r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting);
      r.addEventListener('updatefound', () => {
        const next = r.installing;
        next?.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) setWaiting(next);
        });
      });
    };
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((r) => { registration = r; watch(r); }).catch(() => undefined);

    // Only ever reload because the person asked to (see reload() below).
    const onControllerChange = () => { if (reloadRequested.current) window.location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    const onVisible = () => { if (document.visibilityState === 'visible') registration?.update().catch(() => undefined); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const install = useCallback(async () => {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice.catch(() => undefined);
    setPrompt(null); // the browser only allows one prompt per event
  }, [prompt]);

  function reload() {
    // Never discard unsaved edits silently.
    if (isDirty() && !window.confirm('You have unsaved changes. Reload and discard them?')) return;
    reloadRequested.current = true;
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    else window.location.reload();
  }

  const value = useMemo<PwaState>(() => ({
    canInstall: !!prompt && !installed,
    showIosHint: ios && !installed && !prompt,
    install,
  }), [prompt, installed, ios, install]);

  return (
    <PwaCtx.Provider value={value}>
      {children}
      {waiting && !dismissed && (
        <div role="status" className="fixed bottom-4 left-4 right-4 z-[90] flex flex-wrap items-center gap-3 rounded border border-line border-l-4 border-l-red bg-white px-4 py-3 shadow-md sm:right-auto sm:max-w-md">
          <RefreshCw className="h-4 w-4 shrink-0 text-red" aria-hidden />
          <p className="flex-1 font-semibold">A new version is available</p>
          <Button variant="primary" net={false} size="sm" onClick={reload}>Reload</Button>
          <button type="button" aria-label="Dismiss update notice" className="rounded p-1 hover:bg-line" onClick={() => setDismissed(true)}><X className="h-4 w-4" aria-hidden /></button>
        </div>
      )}
    </PwaCtx.Provider>
  );
}

/** Non-blocking notice shown whenever the browser is offline. */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <div className="flex items-center justify-center gap-2 bg-charcoal px-4 py-2 text-center font-semibold text-white">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
          <span>You are offline — changes cannot be saved</span>
        </div>
      )}
    </div>
  );
}

/** Sidebar control: appears only when the browser offers installation, and never once installed. */
export function InstallApp() {
  const { canInstall, showIosHint, install } = usePwa();
  if (canInstall) {
    return (
      <div className="px-3 pb-4">
        <Button net={false} className="w-full" onClick={install}><Download className="h-4 w-4" aria-hidden /> Install app</Button>
      </div>
    );
  }
  if (showIosHint) {
    return (
      <p className="mx-3 mb-4 rounded border border-line bg-surface px-3 py-2 text-xs text-gray-mid">
        To install on iPhone or iPad, tap Share, then Add to Home Screen.
      </p>
    );
  }
  return null;
}
