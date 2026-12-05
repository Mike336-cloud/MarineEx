# Phase 12 — Testing

## Objective
Execute and verify comprehensive unit, API integration, database constraint, seed-idempotency, security, and Playwright end-to-end test suites across all 5 mandatory workflows.

## Required Inputs
- `.agents/TESTING_STRATEGY.md`

## Implementation Tasks
1. Complete unit test coverage (`packages/shared`, `apps/api` services).
2. Complete Supertest API integration suites covering auth, RBAC, profiles, opportunities, applications, engagements, technical services, training, notifications, and admin.
3. Configure Playwright (`tests/e2e/`) and automate Workflows 1 through 5 plus unauthorized/invalid transition checks.
4. Verify seed idempotency and production-seed guard.

## Acceptance Criteria
- 100% of unit, integration, and E2E tests pass with zero skipped or relaxed assertions.

## Tests to Run
- `pnpm test`
- `pnpm test:integration`
- `pnpm test:e2e`

## Handoff
Proceed to **Phase 13 — Release Readiness**.

