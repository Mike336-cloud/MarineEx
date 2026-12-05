# Phase 13 — Release Readiness

## Objective
Verify production builds, environment validation, migration deployment, logging, security headers, demo-data production guard, GitHub Actions CI workflow, and final documentation.

## Required Inputs
- Passing Phase 12 test suites

## Implementation Tasks
1. Verify `.github/workflows/ci.yml` covers install, lint, typecheck, test, build.
2. Run full clean `pnpm lint`, `pnpm typecheck`, `pnpm build`.
3. Verify `NODE_ENV=production` disables demo seeding and hides demo banner.
4. Update `.agents/IMPLEMENTATION_STATUS.md` and `README.md` with accurate verified commands and results.

## Acceptance Criteria
- Production builds succeed for `apps/api` and `apps/web`.
- All documentation matches actual implemented codebase.

## Handoff
Final release report delivered to user.

