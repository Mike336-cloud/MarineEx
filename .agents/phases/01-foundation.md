# Phase 01 — Foundation

## Objective
Establish the pnpm monorepo, TypeScript strict configuration, linting/formatting, Docker Compose for PostgreSQL, shared packages (`@marinex/config`, `@marinex/shared`, `@marinex/database` skeleton), NestJS API (`apps/api`) with `/api/v1/health` and Swagger `/api/docs`, and Next.js App Router frontend (`apps/web`).

## Required Inputs
- `.agents/ARCHITECTURE.md`, `.agents/DECISION_LOG.md`, `.env.example`

## Implementation Tasks
1. Initialize `package.json`, `pnpm-workspace.yaml`, `.gitignore`, `.prettierrc`, `docker-compose.yml`.
2. Create `packages/config` (base tsconfig, eslint config).
3. Create `packages/shared` (enums, state machine helpers, Zod schemas, shared types + Vitest config).
4. Create `apps/api` (NestJS, ConfigModule, Helmet, CORS, Swagger, global exception filter, `/api/v1/health` endpoint).
5. Create `apps/web` (Next.js App Router, Tailwind CSS, TanStack Query provider, base layout, health status check / landing shell).
6. Run `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and verify `/api/v1/health`.

## Acceptance Criteria
- `pnpm install` succeeds cleanly.
- `apps/api` builds, starts, and `GET /api/v1/health` returns `200 OK`.
- `apps/web` builds and renders without TypeScript or ESLint errors.

## Tests to Run
- `pnpm --filter @marinex/shared test`
- `pnpm typecheck && pnpm lint && pnpm build`

## Handoff
Proceed to **Phase 02 — Database**.

