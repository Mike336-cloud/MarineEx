# DEVELOPMENT_PIPELINE.md

Work must proceed strictly in phase order. A phase cannot be marked `COMPLETED` until its exit criteria and verification checks pass.

| Phase | Name | Depends On | Key Deliverables | Exit Gate |
| --- | --- | --- | --- | --- |
| 00 | Repository Audit & Planning | None | `.agents/*`, `AGENTS.md`, `README.md`, `.env.example` | All planning & instruction files complete |
| 01 | Foundation | 00 | Monorepo, TS/ESLint/Prettier, Docker Compose, Next.js + NestJS skeletons, `/api/v1/health` | Both apps build, start, health check returns 200 |
| 02 | Database | 01 | Prisma schema, initial migration, `@marinex/database`, idempotent Mombasa demo seed | Migration + repeated seed succeed cleanly |
| 03 | Authentication & Authorization | 02 | Register, login, logout, refresh, reset, RBAC guards, protected frontend routes | Auth & RBAC integration tests pass |
| 04 | User Profiles & Organisations | 03 | Candidate profile/skills/quals/experience/portfolio, Org profile/members, verification submit | Profile & org CRUD + ownership tests pass |
| 05 | Marketplace | 04 | Opportunity CRUD, search/filter/pagination, saved opportunities, status transitions | Employer publish & public search tests pass |
| 06 | Applications | 05 | Apply/proposal, duplicate guard, withdraw, shortlist/interview/reject/offer | Full application lifecycle tests pass |
| 07 | Engagements | 06 | Offer acceptance -> engagement, milestones, deliverables, revisions, completion, reviews | Complete engagement & review tests pass |
| 08 | Technical Services & Training | 04 | Technical service request -> match/respond -> assign -> update -> resolution -> knowledge record; Training module | Technical liaison & training tests pass |
| 09 | Administration | 03..08 | User moderation, org/qual verification, opportunity moderation, reports, disputes, categories, audit logs | Admin RBAC & audit trail tests pass |
| 10 | Notifications | 03..09 | Notification entity/API/UI, workflow triggers, email adapter with dev logger | Workflow notifications verified in tests |
| 11 | Frontend Polish | 03..10 | Responsive audit, UI consistency, loading/empty/error states, accessibility pass | Responsive & a11y checks pass |
| 12 | Testing | 11 | Full unit, API integration, Playwright E2E (5 workflows), seed idempotency | All automated test suites pass |
| 13 | Release Readiness | 12 | Production build, env validation, prod-seed guard, final docs & report | Clean `pnpm build` & release checklist verified |

