# AHFID API contract

Base: `http://localhost:4000/api/v1` (set per app via `NEXT_PUBLIC_API_URL`, without the `/api/v1` suffix).
All responses are `{ data, meta? }`; errors are `{ error: { message, details? } }`.
List meta: `{ page, limit, total, pages }`. Query: `?page&limit(<=100)&q&sort&<filters>`.

## Auth (admin app)
- `POST /auth/login {email,password}` -> `{ data: { user, token } }` and sets httpOnly cookie `ahfid_token`.
  Send the token as `Authorization: Bearer <token>` (works cross-site) and/or `credentials: 'include'`.
- `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password {currentPassword,newPassword(>=10)}`.
- Roles: `admin` (everything, incl. publish + delete) and `editor` (create/update, cannot publish or delete).
- Dev admin: `admin@ahfid.local` / `ChangeMe!2026`.

## Publishable resources (public sees `status=published` only)
Admin passes `?all=1` (when authenticated) to list every status; `?status=draft|review|published|archived` filters.
Common fields: `_id, slug, status, publishedAt, isPlaceholder, seo{title,description}, createdAt, updatedAt`.
Detail: `GET /<resource>/:idOrSlug`. Admin: `POST /`, `PUT /:id` (partial), `PATCH /:id/status {status}`, `DELETE /:id` (admin).
Image field shape: `{ url, publicId?, alt?, width?, height? }`. File: `{ url, publicId?, name?, bytes?, mime? }`.

| Resource | Extra fields | Filters |
|---|---|---|
| `/capabilities` | title, order, icon, summary, intro, heroImage, challenges[{title,body}], competencies[], methodology[{title,body}], evidence[{value,label}], ctaTitle, ctaText, relatedCapabilities[] | |
| `/projects` | title, summary, client, funder, partners[], capability(ref), thematicAreas[ref Term], geographies[ref Term], locationText, periodLabel, startYear, endYear, ongoing, services[], heroImage, gallery[image, max 12], overview, challenge, objectives[], role, methodology, activities[], deliverables[], results[{value,label}], lessons, usage, featured, caseStudy, publications[ref], people[ref], relatedProjects[ref] | featured, caseStudy, capability, thematicAreas, geographies |
| `/publications` | title, type(research-publication\|technical-report\|policy-brief\|article\|news\|event\|webinar\|resource\|unclassified), summary, body, authors[], authorPeople[ref], date, coverImage, file, externalUrl, tags[], featured, projects[ref], relatedPublications[ref], event{startsAt,endsAt,location,registrationUrl} | type, featured |
| `/people` | name, tier(board\|executive\|technical\|research\|associate\|advisory), role, bio, expertise[], qualifications[], portrait, email, linkedin, order, projects[ref], publications[ref] | tier |
| `/programmes` | title, category(ai\|project-management\|performance\|accelerator\|fellowship\|summit\|network), section(capacity-building\|knowledge-hub), brand, summary, audience, format, topics[], delivered[], stats[{value,label}], body, coverImage, externalUrl, dateLabel, capability(ref), featured, order | category, section, featured |
| `/partners` | name, kind(client\|funder\|programme\|ecosystem), logo, url, description, order | kind |
| `/testimonials` | quote, author, role, organisation, portrait, order | |
| `/tools` | name, stage(in-use\|testing\|mvp\|prototype\|proof-of-concept, may be empty), category, summary, howItWorks[], stats[{value,label}], coverImage, externalUrl, featured, order, capability(ref) | stage, category, featured |
| `/jobs` | title, type(full-time\|part-time\|contract\|consultancy\|internship\|volunteer), location, summary, description, requirements[], deadline, applyEmail, applyUrl | type |
| `/pages` | title, slug, content(free-form object) | |

Every publishable resource also accepts the filter `?isPlaceholder=true|false`.
`PUT` is a partial update: omitted keys are unchanged. Send `null` for an optional field to clear it (for example `{ "startYear": null }`);
`null` on a required field, `status` or `slug` returns 400. Auto-generated slugs drop apostrophes ("Tiko's" -> "tikos") and gain `-2`, `-3` on collision.
Only admins may set `status: "published"`, on create, update and the status route alike (editors get 403).

References are populated on read (`capability`, `thematicAreas`, `geographies`, `publications`, `people`, `projects`, `authorPeople`).
Send references as 24-hex ids on write.

## Taxonomy (not publishable): `/terms` — `{kind: thematic|geography, name, slug, description, level}`; filter `?kind=`.

## Settings (singleton): `GET /settings` (public: only `verified` stats), `PUT /settings` (admin|editor)
`siteName, tagline, logo, logoWhite, email, businessEmail, phones[], website, offices[{city,country,address,headquarters}], social{linkedin,x,youtube,instagram,facebook}, stats[{value,label,verified}], mission, vision, coreValues[{title,body,icon}]`

## Page content conventions (`/pages/<slug>`, `content`)
- `home`: `hero{ slides[{type:'image'|'video', src, poster?, alt, position?}], intervalMs }`, `heroText{headline,highlight,subline,ctaLabel,ctaHref}`, `about{eyebrow,heading,body,linkLabel,linkHref}`, `featured{eyebrow,heading}`, `cta{text,label,href}`
- `about`: `lead, body[], sectors[]`; `our-approach`: `steps[{title,body}], principles[]`
- `privacy-policy`, `terms-of-use`, `accessibility-statement`: `body[]` (paragraphs).

## Forms (public)
- `POST /enquiries {type: general|partner|collaborate|careers|consultancy|training, name, email, organisation?, phone?, subject?, message(>=10), reference?, website(honeypot, leave empty)}` -> 201. Rate limited.
- `POST /newsletter/subscribe {email, name?, website(honeypot)}` -> 201.
- Admin: `GET /enquiries?status&type&q`, `GET/PUT/DELETE /enquiries/:id` (PUT `{status: new|read|replied|archived, internalNotes}`); `GET /newsletter`, `PUT/DELETE /newsletter/:id`.

## Other
- `GET /search?q=` -> `{ projects[], people[], publications[] }` (published only, min 2 chars).
- `GET /dashboard` (auth) -> counts per content type `{total,published,draft,placeholder}`, enquiries, subscribers, recentEnquiries.
- Media (auth): `GET /media`, `POST /media` (multipart field `file`; images + PDF, 15 MB) -> `{data:{_id,url,publicId,name,mime,bytes,width,height}}`, `PUT /media/:id {alt}`, `DELETE /media/:id` (admin). Uploads go to Cloudinary.
- Users (admin): `GET/POST /users`, `PUT/DELETE /users/:id`.
