# DECISION_LOG.md

## ADR-001: Monorepo with pnpm Workspaces
- **Date**: 2026-12-05
- **Decision**: Use `pnpm` workspaces (`apps/web`, `apps/api`, `packages/database`, `packages/shared`, `packages/config`) without heavy build orchestration unless needed.
- **Reason**: Repository starts empty; `pnpm@9.15.4` is installed; lightweight workspace scripts keep local dev, builds, and CI transparent.
- **Alternatives Considered**: Turborepo, Nx, single-package repo.
- **Consequences**: Clear separation of frontend, backend, database, and shared validation/types; simple `pnpm --filter` commands.

## ADR-002: Authentication via HttpOnly Cookies + Rotating Refresh Session
- **Date**: 2026-12-05
- **Decision**: Issue short-lived JWT access tokens (`15m`) and rotating refresh tokens (`7d`) stored in `HttpOnly`, `SameSite=Lax` cookies, backed by hashed `UserSession` records in PostgreSQL.
- **Reason**: Prevents XSS token theft from `localStorage`/`sessionStorage`, supports immediate logout/suspension revocation, and works cleanly across Next.js App Router and NestJS REST API.
- **Alternatives Considered**: Bearer tokens in `localStorage`, server-side Express sessions only.
- **Consequences**: Frontend API calls must pass `credentials: 'include'`, and CORS must specify exact `CORS_ORIGIN` with `credentials: true`.

## ADR-003: Shared Zod Schemas & State Machines in `@marinex/shared`
- **Date**: 2026-12-05
- **Decision**: Centralize domain enums, state transition maps (`Opportunity`, `Application`, `Engagement`, `TechnicalServiceRequest`), and Zod input schemas in `packages/shared`.
- **Reason**: Ensures frontend forms (`react-hook-form`) and backend validation/state transitions share identical rules without drift.
- **Alternatives Considered**: Separate frontend Zod schemas and backend class-validator DTOs only.
- **Consequences**: Backend uses custom NestJS `ZodValidationPipe` (with Swagger `@ApiProperty` metadata on DTO classes where helpful) and deterministic state-transition helpers.

## ADR-004: Password Hashing with `bcryptjs`
- **Date**: 2026-12-05
- **Decision**: Use `bcryptjs` (cost factor 12) for password hashing and Node `crypto` SHA-256 for high-entropy session/reset token hashing.
- **Reason**: Pure JS `bcryptjs` avoids native C++ addon build failures across sandboxed Linux environments while providing industry-standard salted adaptive hashing.
- **Alternatives Considered**: `argon2` native module, `bcrypt` native module.
- **Consequences**: Zero native toolchain dependencies during `pnpm install`; easily swappable behind `PasswordService`.

## ADR-005: Local File Upload Sandbox + Metadata Persistence
- **Date**: 2026-12-05
- **Decision**: Store uploaded verification/deliverable file metadata in PostgreSQL and binary files in a configured local `UPLOAD_DIR` with UUID filenames, MIME/size validation, and strict path traversal protection.
- **Reason**: Keeps local demonstration self-contained without requiring external S3 credentials while keeping storage behind a replaceable service interface.
- **Alternatives Considered**: External S3/MinIO only, URL-only links without upload handling.
- **Consequences**: Works offline out-of-the-box; production deployments can swap `StorageService` to S3/GCS.

