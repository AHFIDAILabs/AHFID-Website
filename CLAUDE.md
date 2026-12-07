# AHFID website — project instructions

This project adopts `doc/Universal_Software_Engineering_Standards_v1.0.pdf` as its governing engineering reference.
Before substantial work, read it and inspect the actual repository. Apply the mandatory standards, and the
context-dependent ones proportionately. Preserve established architecture and contracts unless a change is justified.
Do not add abstractions, dependencies or infrastructure without a demonstrated need. Verify before declaring completion
and report what ran, what passed and what remains unverified. Never silently weaken security, privacy or data integrity.
Record significant decisions as ADRs in `docs/adr/`.

## Layout
- `backend/` Express + TypeScript + Mongoose, layered by concern: `Configs, Models, Validators, Middlewares, Services, Controllers, Routes, Types, Utils, Seeds`
  (see `backend/README.md`). Controllers stay thin; rules live in Services. API contract: `backend/API.md`.
  This layout is the owner's standing convention: keep using it, do not reorganise by domain module.
- `frontend/` public site, Next.js static export (Tailwind). `admin/` dashboard, Next.js static export, client-side only.
- `doc/` client documents (content audit, design system, handover, portfolios, standards). Treat as source of truth for content and design tokens.
- `docs/adr/` architecture decision records.

## Commands
- Backend: `cd backend && npm run dev` (API :4000) · `npm test` · `npm run typecheck` · `npm run seed`
- Secrets live in `backend/.env` (gitignored). Never print or commit them. `backend/.env.example` lists every variable.

## Content and design rules (client requirements)
- Never invent statistics, partner logos, project results, quotes or people. Unverified stats stay `verified:false`.
  Anything the sources leave blank stays blank or `[bracketed]`, and bracketed text is never shown as real content.
- Seed content comes only from `doc/` files and AHFID's own live site. Seeding never overwrites existing data.
- No AI-looking output: no emoji, gradients/glow/glassmorphism, stock or generated imagery, or filler marketing copy.
  Icons from `lucide-react` only; pictures only real ones from the CMS.
- Brand: red #AA1F29, charcoal #464646, Montserrat; WCAG 2.2 AA.
- Both front ends are static exports. Public content changes need a rebuild (see ADR 0002).
