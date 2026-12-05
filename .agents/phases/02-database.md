# Phase 02 — Database

## Objective
Design and migrate the complete PostgreSQL relational schema via Prisma ORM and create an idempotent, realistic Mombasa & Kenyan coast maritime demo seed script.

## Required Inputs
- `.agents/DATABASE_DESIGN.md`, `docker-compose.yml` / local PostgreSQL

## Implementation Tasks
1. Configure `packages/database` with `prisma/schema.prisma` containing all core identity, skills/career, marketplace, engagement, technical service, training, and operations models.
2. Start local PostgreSQL (or user-space PostgreSQL cluster if Docker daemon is unavailable in sandbox) and create `.env`.
3. Generate Prisma Client and run initial migration (`prisma migrate dev --name init`).
4. Implement `packages/database/prisma/seed.ts` (1 admin, 4 employers, 2 training providers, 3 technical service providers, 12 candidates, 15+ opportunities, 25+ applications, 8+ engagements, 6+ technical service requests, 6+ training opportunities, notifications, knowledge records).
5. Enforce production guard (`NODE_ENV=production` / `ALLOW_DEMO_SEED !== 'true'` aborts demo seed).

## Acceptance Criteria
- Schema validates (`prisma validate`), migrates cleanly, and `seed.ts` runs twice consecutively with identical row counts and zero duplicate errors.

## Tests to Run
- `pnpm db:migrate:deploy`
- `pnpm db:seed && pnpm db:seed`

## Handoff
Proceed to **Phase 03 — Authentication and Authorization**.

