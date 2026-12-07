/* AHFID service worker.
 * Source template: scripts/build-sw.mjs stamps PRECACHE and VERSION into out/sw.js after `next build`.
 * Hand-written on purpose: the rules are few and a build-time library would add dependencies we do not need.
 *
 * Rules (see docs/adr/0004-pwa.md):
 *  - HTML navigations: network first, then cache, then /offline/. HTML is never cache first (the site rebuilds on publish).
 *  - /_next/static (content hashed): cache first.
 *  - Cloudinary images: stale-while-revalidate with entry and age caps.
 *  - Public API GETs: network first.
 *  - Never touch non-GET requests, requests with an Authorization header, or credentialed requests.
 *  - A new worker waits until the page asks it to take over (SKIP_WAITING).
 */
const PRECACHE = /*__PRECACHE__*/[];
const VERSION = '/*__VERSION__*/dev';

const SHELL = `ahfid-shell-${VERSION}`; // precache + /_next/static
const PAGES = 'ahfid-pages';
const IMAGES = 'ahfid-images';
const API = 'ahfid-api';
const KEEP = [SHELL, PAGES, IMAGES, API];

const MAX_PAGES = 40;
const MAX_IMAGES = 80;
const IMAGE_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_API = 40;
const API_MAX_AGE = 24 * 60 * 60 * 1000; // 1 day
const NAV_TIMEOUT = 6000;

// Only public, read-only API resources are ever cached.
const API_ALLOW = /^\/api\/v1\/(search|jobs|programmes|settings|pages|projects|publications|people|partners|testimonials|tools|capabilities|terms)(\/|$|\?)/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      // The offline page and its assets are required; the home page is a best-effort extra fallback.
      await cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })));
      try { await cache.add(new Request('/', { cache: 'reload' })); } catch { /* optional */ }
      // No skipWaiting here: an updated worker waits until the visitor chooses to reload.
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('ahfid-') && !KEEP.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- helpers ---------- */
const STAMP = 'x-sw-cached-at';

// `allowPrivate` is only for requests made with credentials omitted (Cloudinary images): such a response cannot be
// user-specific, and Cloudinary marks transformed images `private` for CDN reasons.
function cacheable(res, allowPrivate) {
  if (!res || res.status !== 200) return false;
  if (res.type !== 'basic' && res.type !== 'cors') return false; // never opaque
  const cc = (res.headers.get('cache-control') || '').toLowerCase();
  if (/no-store/.test(cc) || (!allowPrivate && /private/.test(cc))) return false;
  if (res.headers.has('set-cookie')) return false;
  if (/\bcookie\b/i.test(res.headers.get('vary') || '')) return false;
  return true;
}

async function stamped(res) {
  const headers = new Headers(res.headers);
  headers.set(STAMP, String(Date.now()));
  return new Response(await res.clone().blob(), { status: res.status, statusText: res.statusText, headers });
}

function age(res) {
  const t = Number(res.headers.get(STAMP));
  return t ? Date.now() - t : Infinity;
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys(); // insertion order: oldest first
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/* ---------- strategies ---------- */
async function navigate(request) {
  try {
    const res = await withTimeout(fetch(request), NAV_TIMEOUT);
    const type = res.headers.get('content-type') || '';
    if (cacheable(res) && type.includes('text/html')) {
      const cache = await caches.open(PAGES);
      await cache.put(request, res.clone());
      trim(PAGES, MAX_PAGES);
    }
    return res;
  } catch {
    const cache = await caches.open(PAGES);
    const hit = (await cache.match(request, { ignoreSearch: true })) || (await caches.match(request, { ignoreSearch: true }));
    if (hit) return hit;
    const offline = await caches.match('/offline/');
    return offline || new Response('You appear to be offline.', { status: 503, headers: { 'content-type': 'text/plain' } });
  }
}

async function cacheFirstStatic(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (cacheable(res)) {
    const cache = await caches.open(SHELL);
    await cache.put(request, res.clone());
  }
  return res;
}

async function imageSWR(request) {
  const cache = await caches.open(IMAGES);
  const hit = await cache.match(request.url);
  const fresh = hit && age(hit) < IMAGE_MAX_AGE;
  // Fetch in CORS mode so the response is readable (not opaque) and can be stamped and size-limited.
  const refresh = fetch(request.url, { mode: 'cors', credentials: 'omit' })
    .then(async (res) => {
      if (cacheable(res, true)) {
        await cache.put(request.url, await stamped(res));
        trim(IMAGES, MAX_IMAGES);
      }
      return res;
    })
    .catch(() => null);
  if (fresh) { refresh.catch(() => undefined); return hit; }
  const res = await refresh;
  if (res) return res;
  if (hit) return hit;
  return fetch(request).catch(() => Response.error()); // let the browser handle it (uncached)
}

async function apiNetworkFirst(request) {
  const cache = await caches.open(API);
  try {
    const res = await withTimeout(fetch(request), 8000);
    if (cacheable(res)) {
      await cache.put(request.url, await stamped(res));
      trim(API, MAX_API);
    }
    return res;
  } catch (err) {
    const hit = await cache.match(request.url);
    if (hit && age(hit) < API_MAX_AGE) return hit;
    throw err;
  }
}

/* ---------- routing ---------- */
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Never intercept writes or requests carrying an Authorization header: the browser handles them untouched.
  if (request.method !== 'GET') return;
  if (request.headers.has('authorization')) return;

  const url = new URL(request.url);
  const isApi = url.pathname.startsWith('/api/v1/');
  // Explicitly credentialed API calls (fetch with credentials: 'include') may carry a session cookie: never cache them.
  // (Navigations, images and scripts default to 'include' but the public site sets no cookies; the worker cannot read the
  // Cookie header, so responses marked private/no-store are also never cached; see cacheable().)
  if (isApi && request.credentials === 'include') return;

  if (request.mode === 'navigate') {
    if (url.origin === self.location.origin) event.respondWith(navigate(request));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirstStatic(request));
    return;
  }

  if (url.hostname === 'res.cloudinary.com' && request.destination === 'image') {
    event.respondWith(imageSWR(request));
    return;
  }

  if (isApi && API_ALLOW.test(url.pathname + url.search)) {
    event.respondWith(apiNetworkFirst(request));
    return;
  }
  // Everything else (other origins, admin API paths, etc.) goes straight to the network.
});
