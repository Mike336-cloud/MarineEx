# TESTING_STRATEGY.md

## Testing Pyramid & Tooling

1. **Unit Tests (`Vitest`)**:
   - State-machine transition validators (`Opportunity`, `Application`, `Engagement`, `TechnicalServiceRequest`) in `@marinex/shared` and API services.
   - Matching logic, fee/budget validation, permission/ownership predicates, and DTO schemas.
2. **API Integration Tests (`Vitest` + `Supertest` against test PostgreSQL)**:
   - Auth register/login/logout/refresh/reset flows and cookie security flags.
   - RBAC & resource-ownership negative tests (`401` unauthenticated, `403` wrong role/non-owner).
   - Full lifecycle CRUD & state transition tests for Profiles, Organisations, Opportunities, Applications, Engagements, Technical Services, Training, Notifications, and Admin endpoints.
   - Database constraint checks (duplicate active application rejection, unique review per engagement).
3. **End-to-End Tests (`Playwright`)**:
   - **Workflow 1**: Candidate application flow (login -> browse -> details -> apply -> view status).
   - **Workflow 2**: Employer selection flow (login -> create opportunity -> view applications -> shortlist -> send offer -> candidate accepts).
   - **Workflow 3**: Engagement completion flow (created -> milestone -> submit deliverable -> request revision -> resubmit -> approve completion -> submit review).
   - **Workflow 4**: Technical service request flow (create request -> provider responds -> assign provider -> record update -> org approves outcome -> resolution completed).
   - **Workflow 5**: Administrative verification flow (submit evidence -> admin reviews -> approve/reject -> user receives notification -> audit log recorded).
4. **Build, Type & Security Checks**:
   - `pnpm typecheck`, `pnpm lint`, `pnpm build` across all workspaces.
   - Seed idempotency verification (`pnpm db:seed` twice produces identical counts, no duplicates).
   - Production seed guard test (`NODE_ENV=production` refuses demo seed).

## Test Execution Discipline

- Tests are written alongside each phase, not deferred to Phase 12 alone.
- Every failing test must be investigated and fixed at root cause before advancing phases.

