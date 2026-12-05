# Phase 03 — Authentication and Authorization

## Objective
Implement secure cookie-based JWT authentication, password hashing, session rotation, password reset (console email logger in dev), RBAC guards, and Next.js protected routes.

## Required Inputs
- `packages/database` (`User`, `UserSession`, `PasswordResetToken`)
- `.agents/SECURITY_RULES.md`

## Implementation Tasks
1. Backend `AuthModule`: register, login, logout, refresh, me, forgot-password, reset-password, `JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()`.
2. Rate limiting on auth endpoints via `@nestjs/throttler`.
3. Frontend auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`), AuthContext/session hook, and `middleware.ts` route protection.

## Acceptance Criteria
- Passwords hashed with `bcryptjs` (cost 12); tokens stored solely in `HttpOnly` cookies.
- Unauthenticated protected requests return `401`; unauthorized role requests return `403`.

## Tests to Run
- Unit tests for password hashing & RBAC guard logic.
- Integration tests for register, login, logout, refresh, reset, `401`/`403`.

## Handoff
Proceed to **Phase 04 — User Profiles and Organisations**.

