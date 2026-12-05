# ARCHITECTURE.md

## Monorepo Structure

Managed with `pnpm` workspaces (`pnpm-workspace.yaml`):
- `apps/web`: Next.js (App Router, React, TypeScript, Tailwind CSS) frontend.
- `apps/api`: NestJS REST API (`/api/v1`) with modular domain services, Swagger/OpenAPI (`/api/docs`), and Zod/class-validator DTO validation.
- `packages/database`: Prisma ORM (`schema.prisma`), PostgreSQL migrations, typed `PrismaClient` export, and idempotent seed script (`seed.ts`).
- `packages/shared`: Shared TypeScript types, enums, Zod validation schemas, state-machine transition maps, and domain constants used by both `web` and `api`.
- `packages/config`: Shared ESLint, Prettier, and TypeScript base configuration files.
- `tests/`: Workspace-level `integration/` (Supertest), `e2e/` (Playwright), and `fixtures/`.

## Frontend Architecture (`apps/web`)

- **App Router**: Route groups for public pages (`(public)`), auth pages (`(auth)`), candidate workspace (`(dashboard)/candidate`), employer workspace (`(dashboard)/employer`), provider workspaces (`(dashboard)/training`, `(dashboard)/services`), and admin console (`(dashboard)/admin`).
- **Component Layers**:
  - `src/components/ui/`: Reusable accessible UI primitives (Button, Input, Select, Textarea, Card, Badge, Modal/Dialog, Table, Pagination, EmptyState, ErrorBanner, Skeleton).
  - `src/components/layout/`: Navigation bar, role-aware sidebar, footer with mandatory maritime disclaimer, demo-mode banner.
  - `src/features/*`: Feature-scoped components and forms (opportunities, applications, engagements, profiles, technical-services, training, admin).
- **State & Data Fetching**:
  - TanStack Query (`@tanstack/react-query`) for server state, caching, mutations, and invalidation.
  - React Hook Form + `@hookform/resolvers/zod` consuming schemas from `@marinex/shared`.
  - Centralized API client (`src/lib/api-client.ts`) using `fetch` with `credentials: 'include'` so `HttpOnly` auth cookies are sent automatically without exposing tokens to JS.
- **Route Protection**: Next.js `middleware.ts` + server/client session context checks redirecting unauthenticated users and enforcing role-appropriate dashboards (while backend remains the authoritative enforcement layer).

## Backend Architecture (`apps/api`)

- **Modular NestJS Design**:
  - `common/`: Global exception filter, standardized API response/error envelope, Prisma service, RBAC guards (`JwtAuthGuard`, `RolesGuard`), rate-limiting (`@nestjs/throttler`), audit-log helper, pagination DTOs.
  - Domain modules: `auth`, `users`, `profiles`, `organisations`, `verification`, `skills`, `opportunities`, `applications`, `engagements`, `technical-services`, `training`, `notifications`, `admin`, `health`.
- **Service-Layer Separation**: Controllers handle HTTP routing, DTO parsing, Swagger decorators, and auth decorators (`@Roles()`, `@CurrentUser()`). Business rules, state-transition validation, ownership checks, Prisma transactions, and audit log writes live in `@Injectable()` services.
- **API Versioning**: Global prefix `/api/v1` (except `/api/docs` Swagger UI and `/api/v1/health`).

## Database Architecture (`packages/database`)

- PostgreSQL 16+ accessed exclusively through `@marinex/database` (`PrismaClient`).
- Relational foreign keys, composite unique constraints (e.g., preventing duplicate active applications or duplicate skill links), and targeted indexes on status, type, search fields, and foreign keys.
- Transactional updates (`prisma.$transaction`) for coupled operations: offer acceptance -> engagement creation; milestone/deliverable approval -> status update + audit log; admin verification -> record update + user/org status + notification + audit log.

## API Communication & Contracts

- JSON over HTTP(S) with `application/json`.
- Standard paginated list response: `{ data: T[], meta: { total, page, limit, totalPages } }`.
- Standard error response: `{ statusCode, error, message, details?, timestamp, path }`.
- Internal Prisma errors (`P2002`, `P2025`, etc.) are mapped to safe HTTP `409`/`404`/`400` responses without leaking SQL or schema internals.

## Authentication Approach

- Passwords hashed with `bcryptjs` (cost 12) or Argon2 (`argon2`). (Using `bcryptjs` or Node-native/argon2—let's check compatibility; `bcryptjs` has zero native compilation issues in sandboxed Linux containers while remaining strong at cost 12, or `argon2` if native build works; we will document choice in `DECISION_LOG.md`).
- Short-lived Access JWT (`15m`) + rotating Refresh JWT (`7d`) stored in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies.
- Refresh tokens stored as hashed records (`Session` / token hash) or verified with rotation & revocation on logout/password reset.
- Password reset generates a cryptographic one-time token (stored hashed with expiry), logged to console in local dev via `EmailService`.

## Error-Handling & Logging Strategy

- Global NestJS `HttpExceptionFilter` normalizes all exceptions, logs 5xx errors with structured context (excluding secrets/passwords/cookies), and returns sanitized client messages.
- Sensitive fields (`passwordHash`, tokens, cookies) are redacted from logs.
- All critical admin actions, verification decisions, engagement state changes, and technical service approvals write structured entries to `AuditLog`.

## Deployment Architecture

- Container-ready Node.js services (`apps/api` and `apps/web`) backed by managed PostgreSQL.
- Local development via `docker-compose.yml` (PostgreSQL 16) + `pnpm dev`.
- CI via `.github/workflows/ci.yml` running lint, typecheck, unit tests, integration tests, and build verification.

