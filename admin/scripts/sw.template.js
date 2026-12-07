/*
 * AHFID Admin service worker: app shell only.
 *
 * Generated into out/sw.js by scripts/build-sw.mjs, which injects the version and the precache lists.
 *
 * What it does
 *   - Precaches the static shell: content-hashed /_next/static files, route HTML, icons, manifest, offline page.
 *   - /_next/static (content-hashed): cache first.
 *   - HTML navigations: network first; the cached shell is the fallback, then offline.html.
 *
 * What it never does (data integrity)
 *   - Touch API traffic: only same-origin GETs are ever handled; cross-origin requests, /api/, non-GET
 *     requests and anything carrying an Authorization header are passed straight to the network.
 *   - Cache or replay writes, queue requests, or run background sync. There is no offline editing.
 *   - Cache responses marked no-store/private, or that are not plain 200 same-origin responses.
 *   - Activate a new version on its own: an updated worker waits until the page asks it to take over,
 *     so a reload never interrupts a form that has unsaved changes.
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE_JSON__; // { static: string[], shell: string[] }

const STATIC_CACHE = 'ahfid-admin-static'; // content-hashed files: safe to share across versions
const SHELL_CACHE = `ahfid-admin-shell-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const NAV_TIMEOUT_MS = 8000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const statics = await caches.open(STATIC_CACHE);
      const have = new Set((await statics.keys()).map((r) => new URL(r.url).pathname));
      await Promise.all(
        PRECACHE.static.filter((u) => !have.has(u)).map((u) => statics.add(new Request(u, { cache: 'reload' }))),
      );
      const shell = await caches.open(SHELL_CACHE);
      await Promise.all(PRECACHE.shell.map((u) => shell.add(new Request(u, { cache: 'reload' }))));
    })(),
  );
  // No skipWaiting here: an updated worker waits for the page to ask (see the message handler).
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop shells from older versions and hashed files that the current build no longer references.
      for (const name of await caches.keys()) {
        if (name.startsWith('ahfid-admin-shell-') && name !== SHELL_CACHE) await caches.delete(name);
      }
      const statics = await caches.open(STATIC_CACHE);
      const keep = new Set(PRECACHE.static);
      for (const req of await statics.keys()) {
        if (!keep.has(new URL(req.url).pathname)) await statics.delete(req);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function storable(res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return false;
  const cc = (res.headers.get('cache-control') || '').toLowerCase();
  return !cc.includes('no-store') && !cc.includes('private');
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (storable(res)) cache.put(request, res.clone());
  return res;
}

/** Cached pages are keyed by path only: /projects/edit?id=1 and ?id=2 are the same static shell. */
const shellKey = (url) => new Request(url.origin + (url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : '/'));

async function navigate(request) {
  const url = new URL(request.url);
  const shell = await caches.open(SHELL_CACHE);
  const cached = () => shell.match(shellKey(url));

  const network = fetch(request).then(
    async (res) => {
      if (storable(res) && (res.headers.get('content-type') || '').includes('text/html')) {
        await shell.put(shellKey(url), res.clone());
      }
      return res;
    },
    () => null,
  );

  // Network first. If it is slow and a cached shell exists, show the shell rather than waiting.
  const first = await Promise.race([network, new Promise((r) => setTimeout(() => r('slow'), NAV_TIMEOUT_MS))]);
  if (first && first !== 'slow') return first;
  const fallback = await cached();
  if (fallback) return fallback;
  if (first === 'slow') {
    const late = await network;
    if (late) return late;
  }
  return (await shell.match(OFFLINE_URL)) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  // Anything that is not a plain GET, or that carries credentials, is never touched.
  if (request.method !== 'GET') return;
  if (request.headers.has('authorization')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // the API lives on another origin
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request));
    return;
  }
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request));
  }
  // Everything else (RSC payloads, icons, manifest, sw.js itself) goes to the network untouched.
});
