# Deploying AHFID on Render

Three services, defined in `render.yaml` at the repository root (see ADR 0002 and ADR 0003):

| Service | What | Domain (proposed) |
| --- | --- | --- |
| `ahfid-api` | Express API, Node web service | `api.ahfid.org` |
| `ahfid-site` | Public site, static export | `www.ahfid.org` |
| `ahfid-admin` | Admin dashboard, static export | `admin.ahfid.org` |

Keep all three under one registrable domain (ADR 0002). The domains above are placeholders: change them in
`render.yaml` (`CLIENT_ORIGINS`, `PUBLIC_API_URL`, `NEXT_PUBLIC_*`) if the client chooses others.

## Before the first deploy
1. **MongoDB Atlas**: create a production database user and a connection string. Add Render's outbound IPs (shown on the
   API service's Connect tab) to the Atlas network access list. Do not open it to `0.0.0.0/0`.
2. **Cloudinary**: the `CLOUDINARY_URL` for the production account (copy it from the Cloudinary dashboard).
3. **Email (optional)**: it only notifies staff when someone submits an enquiry; nothing else uses email (admin sign-in has
   no email step). Enquiries are saved and shown in the admin whether or not email is set up. Preferred: Microsoft Graph.
   Register an app in Entra, add the **Mail.Send** *application* permission and grant admin consent, create a client
   secret, then set `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET` and `GRAPH_SENDER` (the mailbox that
   sends). All four are needed. Limit the app to that one mailbox with an Exchange Application Access Policy, otherwise it
   can send as any mailbox in the organisation. Graph sends as `GRAPH_SENDER`, so `MAIL_FROM` is ignored. Alternative: SMTP
   (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`), used only when Graph is not configured. With neither, emails are
   only logged. Render asks for every `sync: false` value; leave the ones you do not use empty.
4. **First admin**: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. The development default password
   (`ChangeMe!2026`) must never be used in production. Change the password again from "My account" after first sign-in.
5. **Content**: run the seed once against production only if the database is empty (`npm run seed` in `backend/`, with the
   production `MONGODB_URI`). Seeding never overwrites existing data.

## Deploy order
1. Create the Blueprint from `render.yaml`. Fill in the prompted secrets.
2. Wait for `ahfid-api` to pass its health check (`/health`).
3. Create a **deploy hook** for `ahfid-site` (Settings, Deploy Hook) and put its URL in the API's
   `SITE_DEPLOY_HOOK_URL`. After that, publishing in the admin rebuilds the public site by itself.
4. Trigger a manual deploy of `ahfid-site` and `ahfid-admin` (they need the API reachable to build).
5. Attach the custom domains and wait for the TLS certificates.

## Checks after deploy
- `https://api.ahfid.org/health` returns `{"ok":true}`.
- Sign in at the admin, edit a draft, publish it, and confirm the public site rebuilds and shows it (2 to 4 minutes).
- Submit the public contact form and confirm the enquiry appears in the admin and, if email is configured, that the
  notification arrives. A Graph failure is written to the API log as `[mail] delivery failed` with the HTTP status and code.
- Open a legacy URL such as `/about-us/` and confirm it redirects with a 301.
- Lighthouse and axe on the live URL, and the PWA install prompt on a real phone (not yet done).

## Known gaps to close before launch
- **Redirects**: `frontend/redirects.json` slugs were inferred from the old navigation. Confirm against a crawl of the
  live ahfid.org, then regenerate the `routes` in `render.yaml`.
- **Security headers**: the file sets the basic set. A Content-Security-Policy is not included yet; add it once the final
  third-party origins (Cloudinary, any analytics) are known.
- **Backups**: enable Atlas backups; the API holds no files of its own in production (media lives in Cloudinary).
- **Verified**: a fresh clone builds with `npm ci --include=dev && npm run build` for all three services (backend, public
  site with every page prerendered, admin). The public-site build needs the API reachable and refuses to build without it.
- **Not verified**: `render.yaml` has not been applied to a real Render account, and the API has not been started against
  the production database.

## Database name and Blueprint syncs
Render re-applies every `value:` in `render.yaml` on each Blueprint sync (each push), overwriting anything edited in the
dashboard. `MONGODB_DB_NAME` is therefore set in `render.yaml` (`AHFID-Website`, the database that holds the content).
If the database is ever renamed, change it there. `/health` reports 503 until the database is connected, and the public
site build refuses to finish when the API returns no settings or no projects, people, partners or capabilities.

## Using Render's own addresses, and moving to the custom domains
`render.yaml` currently uses `https://ahfid-api.onrender.com`, `https://ahfid-site.onrender.com` and
`https://ahfid-admin.onrender.com`, so everything works before the domains exist. `NEXT_PUBLIC_*` values are baked into
the static sites at build time, and `CLIENT_ORIGINS` must match the browser origin exactly. Render re-applies the values
in `render.yaml` on every sync, so never rely on editing them in the dashboard. To move to the real domains, change
`CLIENT_ORIGINS`, `PUBLIC_API_URL` and the `NEXT_PUBLIC_*` values in `render.yaml`, push, and let both sites rebuild.

