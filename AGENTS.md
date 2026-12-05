# AGENTS.md — Maritime Talent & Technical Services Hub

## Project Overview

**Maritime Talent & Technical Services Hub** (Marinex) is a specialised B2B maritime marketplace and technical coordination platform inspired by Upwork's structured workflow, connecting maritime organisations with maritime talent, learners, training providers, and authorised technical service providers.

### Non-Negotiable Domain Boundaries

1. **No Automatic Competency Certification**: An account, profile, or platform record never automatically certifies a person's professional competence or seaworthiness.
2. **No Regulatory Replacement**: The platform does not replace professional licensing (e.g., STCW), flag-state or port-state maritime regulators, classification societies, authorised technical service providers, qualified engineers, or safety-critical decision-makers.
3. **No Automated Safety-Critical Instructions**: The platform must never automatically generate or approve safety-critical repair instructions. All technical service resolutions and knowledge records require explicit review and approval by authorised personnel.
4. **Fictional Demo Data Only**: All seeded organisations, individuals, and technical cases represent fictional Mombasa and Kenyan coast maritime ecosystem examples for local demonstration only. Demo credentials must never be seeded into production.

## Mandatory Session Startup Protocol

At the beginning of every development session:
1. Read `AGENTS.md` (this file).
2. Read `.agents/README.md`.
3. Read `.agents/PROJECT_CONTEXT.md`.
4. Read `.agents/ARCHITECTURE.md`.
5. Read `.agents/DEVELOPMENT_PIPELINE.md`.
6. Read `.agents/IMPLEMENTATION_STATUS.md`.
7. Read the relevant `.agents/phases/<phase>.md` file for the current active phase.
8. Inspect existing code before making changes.

## Engineering Standards

- **Language**: Strict TypeScript across frontend, backend, database, and shared packages. Avoid `any`.
- **Architecture**: Clean separation between presentation (`apps/web`), REST API & domain services (`apps/api`), database schema/client (`packages/database`), and shared contracts/validators/constants (`packages/shared`).
- **Validation**: Validate all inputs with DTOs / Zod schemas at API and UI boundaries. Never trust client-supplied ownership or status transitions.
- **Authorization**: Enforce RBAC and resource ownership checks on every protected backend endpoint. Hiding UI controls is never authorization.
- **Database**: All persistence uses PostgreSQL via Prisma ORM. Use transactions for multi-step state transitions and audit logging.
- **Security**:
  - Never store plaintext passwords (use Argon2id or bcrypt with strong cost).
  - Never store sensitive auth tokens in `localStorage` or `sessionStorage`; use `HttpOnly`, `SameSite=Lax` cookies.
  - Never expose internal database errors or stack traces to API consumers.
  - Never commit secrets or `.env` files.
- **UI States**: Every major page and data view must handle loading, empty, success, and error states, plus responsive desktop/tablet/mobile layouts and accessible forms/controls.
- **Verification**: Never mark a phase `COMPLETED` unless its acceptance criteria are met and its tests pass.

## Repository Structure

```text
Marinex/
├── AGENTS.md
├── README.md
├── .env.example
├── .gitignore
├── pnpm-workspace.yaml
├── package.json
├── docker-compose.yml
├── .agents/
├── apps/
│   ├── web/        # Next.js App Router frontend
│   └── api/        # NestJS REST API (/api/v1)
├── packages/
│   ├── database/   # Prisma schema, migrations, seed, client
│   ├── shared/     # Shared types, enums, Zod schemas, state-machine helpers
│   └── config/     # Shared ESLint, Prettier, TSConfig presets
├── tests/
│   ├── e2e/        # Playwright end-to-end tests
│   ├── integration/# Supertest API integration tests
│   └── fixtures/   # Shared test helpers and fixtures
└── .github/
    └── workflows/
        └── ci.yml
```

