# AHFID backend

Express + TypeScript + Mongoose. API contract: [API.md](API.md). Architecture decisions: [../docs/adr](../docs/adr).

## Structure (separation of concerns)

```
src/
  Configs/      env, db, cloudinary, cors, auth (cookie + bcrypt settings), storage, error (HttpError + mapping)
  Models/       Mongoose schemas, enums and indexes (one file per collection; _shared.ts holds common sub-schemas)
  Validators/   Zod request schemas, separate from persistence
  Middlewares/  auth (session + role), rateLimiters, upload (multer), errorHandler
  Services/     Business rules, no Express types: contentService, authService, mediaService, engagementService,
                settingsService, searchService, dashboardService, plus mailer, rebuild (deploy hook), audit
  Controllers/  Thin HTTP layer: parse input, call a service, write the audit line, shape the response
  Routes/       Wiring only: which middleware and controller serve each path (index.ts mounts /api/v1)
  Types/        Shared types and the Express request augmentation
  Utils/        Small pure helpers (slugify, paging, asyncHandler)
  Seeds/        seed (real AHFID content), bootstrap (first admin), syncIndexes, reslug, upload-assets
  app.ts        Builds the Express app (no listening, so tests can import it)
  index.ts      Process entry point: connect, bootstrap, seed (dev only), listen
tests/          node:test + supertest-style API tests against an in-memory MongoDB
```

Dependency direction: Routes → Controllers → Services → Models. Services never import Express; Controllers never contain rules.
Content collections share one generic service and controller (`contentService`, `contentController`); a new content type
needs a model, a Zod schema and one `contentRouter(...)` entry in `Routes/contentRoutes.ts`.

## Commands
| Command | Purpose |
|---|---|
| `npm run dev` | API on :4000 with reload |
| `npm test` | API tests (needs about 500 MB free disk for the in-memory MongoDB) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Fill **empty** collections from the supplied AHFID content (never overwrites) |
| `npm run indexes` | Make DB indexes match the models; drops undeclared ones. Review output before using on production |

## Environment
See `.env.example`. With `MONGODB_URI` empty (development only) an embedded MongoDB is used. `CLOUDINARY_URL` enables
Cloudinary uploads; without it, uploads are written to `uploads/` (development only).
