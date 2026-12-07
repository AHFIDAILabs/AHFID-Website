# ADR 0001: Layered single-deployment API on Express, TypeScript and MongoDB

Status: accepted · Date: 2026-12-01

## Context
The handover specifies Node/Express/TypeScript, MongoDB and one module per business domain. Content is a small, read-heavy,
low-write set shared by a public site and an admin dashboard. There is no multi-tenant or high-throughput requirement.

## Decision
One deployable API with modules under `backend/src/Modules` (Auth, Projects, Publications, People, ...). A generic CRUD router
(`Utils/crud.ts`) holds the shared list/detail/create/update/status/delete behaviour; each module supplies its Mongoose model and
Zod schema. Records link by reference, with Project at the hub, so related content is never duplicated.

## Consequences
- Simple deployment and no distributed failure modes. Modules must not reach into each other's models except through references.
- The generic content service is a deliberate DRY choice; resources with different rules (Enquiries, Newsletter, Auth, Media, Settings) have their own services and controllers.
- Indexes are declared on the models for the real list queries (status first, then filter, then sort order). `npm run indexes` reconciles the database with them.
- Search is regex-based for now (no text indexes are kept, since nothing uses them). Atlas Search (handover item) is deferred until content volume justifies it. Debt recorded here.
- No multi-document transactions are used: each write touches one document.

## Risks
Concurrent edits are last-write-wins. Acceptable for a small editorial team; revisit with `updatedAt` precondition checks if it becomes a problem.
