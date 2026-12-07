'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Share } from 'lucide-react';

/** Registers the service worker (production, HTTPS or localhost only) and shows a non-blocking update notice. */
export function PwaRegister() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const reloading = useRef(false);
  // Only reload for a controller change the visitor asked for (clicking Reload). The very first install also
  // changes the controller, and that must never reload the page.
  const reloadRequested = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;
    const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    if (!secure) return;

    let registration: ServiceWorkerRegistration | undefined;
    // A newer worker arriving after a dismissal must show the notice again.
    const offer = (worker: ServiceWorker) => { setWaiting(worker); setDismissed(false); };
    const track = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          // "installed" with an existing controller means an update is waiting; the first install is not an update.
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        });
      });
    };

    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((reg) => {
      registration = reg;
      track(reg);
      reg.update().catch(() => undefined);
    }).catch(() => undefined);

    const onControllerChange = () => {
      if (!reloadRequested.current || reloading.current) return;
      reloading.current = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    const onVisible = () => { if (document.visibilityState === 'visible') registration?.update().catch(() => undefined); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const reload = useCallback(() => {
    reloadRequested.current = true;
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    else window.location.reload();
  }, [waiting]);

  if (!waiting || dismissed) return null;
  return (
    <div role="status" className="fixed bottom-4 left-4 right-4 z-50 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-4 shadow-[0_8px_24px_rgba(70,70,70,0.2)] sm:left-auto sm:max-w-sm">
      <p className="flex-1 text-[15px]">A new version is available.</p>
      <button type="button" onClick={reload} className="btn btn-primary !min-h-11 !px-4">Reload</button>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss update notice" className="btn btn-secondary !min-h-11 !px-4">Dismiss</button>
    </div>
  );
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  return ios && safari;
}

/** Footer install control: a button only when the browser offers installation; a short hint on iOS Safari. */
export function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandalone()) { setInstalled(true); return; }
    setIos(isIosSafari());
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setEvent(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  if (event) {
    return (
      <button
        type="button"
        className="btn btn-ghost-light"
        onClick={async () => {
          await event.prompt();
          const choice = await event.userChoice;
          if (choice.outcome === 'accepted') setInstalled(true);
          setEvent(null);
        }}
      >
        Install app
      </button>
    );
  }
  if (ios) {
    return (
      <p className="t-small flex items-start gap-2 text-white/85">
        <Share size={16} className="mt-0.5 flex-none" aria-hidden="true" />
        <span>To install this site: tap Share, then Add to Home Screen.</span>
      </p>
    );
  }
  return null;
}
