# AHFID website admin

Back-office for the AHFID website. A Next.js (App Router, TypeScript, Tailwind) app exported as **static HTML**
(`output: 'export'`); all data comes from the backend API in the browser.

## Run

```bash
cp .env.example .env.local     # optional; defaults shown below
npm install
npm run dev                    # http://localhost:3001
npm run build                  # static site in out/
npm run typecheck
```

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend origin (without `/api/v1`). Baked in at build time. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public site origin, used for "View on site" links. |

The API must allow this app's origin in its `CLIENT_ORIGINS`.

## What is in it

Dashboard, Pages (with a dedicated hero slides editor), Projects, Capabilities, Publications, People, Programmes,
Partners, Testimonials, Careers, Taxonomy, Enquiries inbox, Newsletter (with CSV export), Media library,
Site settings, Users (admin only) and My account.

Resource screens are driven by configuration in `src/lib/resources.ts` (fields, columns, filters). To add a
field, add it there; the form engine (`src/components/form`) and payload conversion (`src/lib/forms.ts`) handle
the rest. Pages are the exception: `src/components/PageEditor.tsx` maps each page slug to a form and keeps
any content without a form editable as JSON.

## Routing

Static export means no runtime dynamic routes. Lists live at `/<resource>`, new records at `/<resource>/new`,
and editing uses a query parameter: `/<resource>/edit?id=<id>`. Enquiries open at `/enquiries/view?id=<id>`.

## Authentication tradeoff

On sign-in the API returns a token. This app keeps it **in memory and in `sessionStorage`** and sends it as
`Authorization: Bearer`, and also sends `credentials: 'include'` so the API's httpOnly cookie works where the
browser allows it.

- Why not cookie only: the admin and the API will be on different hosts. If they are not on the same
  registrable domain (for example `admin.ahfid.org` and `api.ahfid.org`), browsers that block third-party cookies
  would break a cookie-only login. The bearer token works everywhere.
- The cost: a token in `sessionStorage` can be read by any script running on the admin origin, so an XSS bug
  would expose it. Mitigations: no third-party scripts, no `dangerouslySetInnerHTML`, the token clears when the
  tab closes, and the API re-checks the account on every request (a deactivated user loses access at once).
- A 401 from any request clears the session and returns to the login page.

## Workflow and roles

Status moves Draft, In review, Published, Archived. Editors can create and edit and send for review; only
administrators can publish or delete (the API enforces this and the UI mirrors it). The public site is static,
so published changes appear after its next rebuild.

## Accessibility

Native `<dialog>` for modals (focus trap and Escape), labelled controls, visible 2px focus ring, keyboard
alternatives (buttons) for every reorder action, `aria-sort` on sortable columns, live toasts.

## Installable app (PWA)

The admin installs as "AHFID Admin" (see `public/manifest.webmanifest`, ADR 0004). It is an **app shell only**.

- **Service worker** (`scripts/sw.template.js`, written to `out/sw.js` by `npm run build`). Registered in production
  only, over HTTPS or localhost. It precaches the route HTML, the content-hashed `/_next/static` files, the icons, the
  manifest and `offline.html`. Hashed assets are cache first; page navigations are network first with the cached shell as
  the fallback, then the offline page.
- **Never cached or replayed:** API requests (they are cross-origin and are never intercepted), any non-GET request, and
  anything carrying an `Authorization` header. There is no offline editing and no background sync, so there is nothing
  that can write stale or conflicting data.
- **Offline:** a banner reads "You are offline — changes cannot be saved". Save, publish, delete, upload and other
  write buttons are disabled (the `Button` component does this; pass `net` for secondary buttons that need the network).
  A reload offline keeps you signed in (the session is only ended by a 401) and opens the cached shell.
- **Updates:** a new worker waits. The page shows "A new version is available" with a Reload button. Nothing reloads by
  itself, and Reload asks first if a form has unsaved changes.
- **Install button:** "Install app" appears at the bottom of the sidebar only when the browser offers installation, and
  disappears once installed. iOS shows a short Add to Home Screen hint.
- **Icons** in `public/icons` are the client's logo files copied unchanged from `brand/`. Do not edit or resize them.

Test the production build locally: `npm run build && npm run serve` (serves `out/` on http://localhost:3001 with the same
cache headers as the host). The worker is not registered by `npm run dev`.

### Hosting requirements (when deploying)

`sw.js`, `manifest.webmanifest` and the HTML pages must be served with `Cache-Control: no-cache` so updates are picked up.
Only `/_next/static/*` should be long-lived (`public, max-age=31536000, immutable`). Serve `/<route>` from `<route>.html`
(clean URLs), and serve `.webmanifest` as `application/manifest+json`. The admin and the API should share a registrable
domain (for example `admin.ahfid.org` and `api.ahfid.org`).
