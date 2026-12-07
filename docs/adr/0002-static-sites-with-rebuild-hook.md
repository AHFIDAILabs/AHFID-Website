# ADR 0002: Static public site and admin, rebuilt on content change

Status: accepted · Date: 2026-12-01

## Context
The client wants both front ends hosted as static sites on Render. Content is edited in the admin, and detail pages
(`/our-work/[slug]` etc.) are generated from it.

## Decision
- Admin: static export, client-side only, data loaded from the API after login.
- Public site: static export. Pages are generated at build from the API. After any content mutation the API calls a Render
  deploy hook (`SITE_DEPLOY_HOOK_URL`), debounced by `REBUILD_DEBOUNCE_MS` so a burst of edits causes one rebuild.
- Forms, search and filters call the API directly from the browser.

## Consequences
- Published changes appear after the rebuild (about 2 to 4 minutes). Drafts cannot be previewed on the public site.
- The build needs the API reachable, so the build fetch retries with backoff. The API must not be on a sleeping tier.
- Moving to SSR/ISR later does not change the API.

## Cookies and domains
`*.onrender.com` services are different sites, so a cookie set by the API is third-party to the admin. The admin therefore
authenticates with a Bearer token (ADR 0003) and, in production, the three services should share one registrable domain
(for example www., admin. and api. subdomains of ahfid.org).
