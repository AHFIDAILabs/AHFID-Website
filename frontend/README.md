# AHFID public website

Next.js (App Router) + TypeScript + Tailwind CSS v4, built as a **fully static export** (`output: 'export'`).
Every page is rendered at build time from the content API (`backend/`). Forms, search and filters call the API from the browser.

## Run

```bash
cp .env.example .env.local      # optional; defaults point at localhost
npm install
npm run dev                     # http://localhost:3000  (API must be running on :4000)
npm run typecheck
npm run build                   # next build, then scripts/build-sw.mjs stamps out/sw.js
```

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | API origin, without `/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | `https://www.ahfid.org` | Canonical URLs, sitemap, Open Graph |

## How the build behaves

- Content is fetched with retry and backoff (4 attempts). If the API is **unreachable** the build fails with a clear message rather than publishing an empty site.
- A collection that is reachable but **empty** still builds (the empty-state pages render; a `_none` placeholder route returns the 404 view).
- Content changes need a rebuild. The backend is expected to trigger one on publish (deploy hook; not set up yet).

## Structure

```
src/app/            routes (see below)
src/components/     Header, Hero, Footer, cards, Browser (filters/pagination), Forms, SearchPanel
src/lib/            api (fetch + retry), img (Cloudinary), nav, content (fallback copy), utils
redirects.json      legacy ahfid.org paths -> new routes (for the host to apply as 301s)
```

Routes: `/`, `/who-we-are/{vision-mission-values,our-approach,leadership-governance,our-partners}`,
`/what-we-do/[capability]`, `/our-work` (+ `?view=thematic|geography|case-studies`) and `/our-work/[project]`,
`/knowledge-hub/{research-publications,technical-reports,policy-briefs,articles-insights,news-updates,events-webinars,programmes}`
and `/knowledge-hub/[publication]`, `/programmes/[programme]` (all programmes, both sections),
`/people` with `/people/{board-governance,executive-leadership,technical-experts,research-innovation,associates-consultants}` and `/people/[profile]`,
`/get-involved/{partner-with-us,careers,consultancy-opportunities,collaborate-with-us,general-enquiries}`, `/get-involved/careers/[job]`,
`/search`, `/contact`, `/privacy-policy`, `/terms-of-use`, `/accessibility-statement`, `sitemap.xml`, `robots.txt`.

## Content rules baked in

- Pictures come only from the CMS. A record without an image shows no image block (cards) or a neutral surface block; there are no stock or generated images.
- Values in `[square brackets]` are placeholders and never render as real copy. Draft legal pages show a "being prepared" notice.
- Stats come from `/settings`; unverified ones are filtered out by the API and again client-side.
- Hero slides are `pages/home` → `content.hero.slides[]` (`{type:'image'|'video', src, poster?, alt, position?}`) and `intervalMs`.
- Get Involved intro copy falls back to `src/lib/content.ts`; a CMS page with the same slug (`pages/partner-with-us`, `content.lead`, `content.audiences[]`) overrides it.

## Known behaviour

- The static export writes Next's prefetch payloads to nested folders but the client requests flat filenames, so the browser logs harmless 404s for `__next.*.txt?_rsc=` on link prefetch. Navigation still works. If the host supports rewrites, map `/__next.<a>.<b>.txt` to `/__next.<a>/<b>.txt`.
- Static hosting needs the host's 404 page set to `404.html`.

## PWA (installable, offline fallback)

Follows `docs/adr/0004-pwa.md`.

- `src/app/manifest.ts` emits `/manifest.webmanifest` (name, short name AHFID, theme `#AA1F29`, standalone, scope `/`, icons 192/512 and a maskable 512).
- Icons in `public/icons/` are the client's logo files copied unchanged from `brand/` (never recolour, crop or redraw them).
- `sw-src/sw.js` is a hand-written service worker (no dependencies; the rules are few). `scripts/build-sw.mjs` runs after `next build` and writes `out/sw.js` with the hashed shell assets of the `/offline/` page and a version derived from them, so the worker only changes when the app shell or the worker changes, not on every content publish.
- Registered only in production, over HTTPS or `localhost` (`src/components/Pwa.tsx`).
- Strategies: HTML navigations network first, then cache, then `/offline/` (never cache first); `/_next/static` cache first; Cloudinary images stale-while-revalidate (80 entries, 30 days); public API GETs network first (40 entries, 1 day). Non-GET requests and requests with an `Authorization` header are never intercepted, and credentialed API calls are skipped. Responses marked `private` or `no-store` and opaque responses are never stored. Old caches are deleted on activate.
- A new worker waits. The page shows "A new version is available" with Reload and Dismiss buttons; Reload tells the worker to take over and reloads once.
- Forms (enquiry, newsletter) show "You appear to be offline" and refuse to send while offline. Nothing is queued.
- Footer "Install app" button appears only when the browser fires `beforeinstallprompt`; on iOS Safari a short Share, Add to Home Screen hint is shown instead.

### Hosting requirements (when deploying)

- `sw.js` and `manifest.webmanifest` must be served with `Cache-Control: no-cache` (the browser must always revalidate them), and `sw.js` as `application/javascript`.
- `/_next/static/*` can be `public, max-age=31536000, immutable`.
- Serve `/sw.js` from the site root so its scope is `/`.

### Limits

- The worker cannot read the `Cookie` request header. The public site sets no cookies; keep it that way, or the worker must be changed to bypass caching for cookie-bearing responses.
- Lighthouse is not part of the repo; installability was checked with Chromium's installability API in Playwright.
