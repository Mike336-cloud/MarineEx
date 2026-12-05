# Maritime Talent & Technical Services Hub (Marinex)

A specialised maritime talent marketplace, training portal, and technical service coordination platform connecting maritime organisations with verified maritime professionals, learners, training providers, and authorised technical service providers.

> **Disclaimer**: This platform facilitates talent discovery, engagement tracking, training coordination, and authorised technical service liaison. A platform account or profile does not certify professional competence, nor does it replace maritime licensing, classification societies, authorised engineers, or safety-critical decision-makers.

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, React Hook Form, Zod, TanStack Query, Lucide Icons
- **Backend**: NestJS, TypeScript, REST API (`/api/v1`), Swagger/OpenAPI (`/api/docs`), Zod/DTO validation
- **Database**: PostgreSQL, Prisma ORM, Prisma Migrations, Idempotent Seed Script
- **Auth**: Email/password (Argon2id/bcrypt), JWT in `HttpOnly` secure cookies + refresh/session rotation, RBAC guards
- **Testing**: Vitest (unit), Supertest (API integration), Playwright (E2E)
- **Monorepo**: pnpm workspaces

## Quick Start

### Prerequisites

- Node.js `>= 22.x`
- pnpm `>= 9.x`
- PostgreSQL `>= 16` (via Docker Compose or local PostgreSQL service)

### 1. Environment Configuration

```bash
cp .env.example .env
```

Review `.env` and adjust `DATABASE_URL` and secrets as needed for local development.

### 2. Start PostgreSQL

Using Docker Compose:
```bash
docker compose up -d postgres
```

Or ensure your local PostgreSQL instance is running and matches `DATABASE_URL`.

### 3. Install Dependencies

```bash
pnpm install
```

### 4. Run Database Migrations and Seed Data

```bash
pnpm db:migrate:deploy
pnpm db:seed
```

To reset and re-seed local development data:
```bash
pnpm db:reset
```

### 5. Run Development Servers

```bash
pnpm dev
```

- Web App: `http://localhost:3000`
- API Base URL: `http://localhost:4000/api/v1`
- Swagger OpenAPI Docs: `http://localhost:4000/api/docs`

## Demo Accounts (Local Development Only)

> **Warning**: All seeded organisations and people are **DEMO / fictional** entities inspired by the Mombasa and Kenyan coast maritime ecosystem. Demo seeding is strictly disabled when `NODE_ENV=production` or `ALLOW_DEMO_SEED=false`.

All seeded demo accounts use the development password configured in `DEMO_SEED_PASSWORD` (default in `.env.example`: `MaritimeDemo!2026`).

| Role | Email | Fictional Name / Organisation |
| --- | --- | --- |
| Administrator | `admin@marinex.demo` | Amina Mwangi (Platform Admin) |
| Employer | `hr@coastlinemarine.demo` | Coastline Marine Services (DEMO) |
| Employer | `ops@blueharbourrepair.demo` | BlueHarbour Ship Repair (DEMO) |
| Employer | `talent@mombasalogistics.demo` | Mombasa Maritime Logistics (DEMO) |
| Employer | `eng@kilindiniengineering.demo` | Kilindini Marine Engineering (DEMO) |
| Training Provider | `admissions@coastalskills.demo` | Coastal Skills Training Centre (DEMO) |
| Training Provider | `training@nyaliseafarers.demo` | Nyali Seafarers Academy (DEMO) |
| Technical Service Provider | `dispatch@oceanworkstech.demo` | OceanWorks Technical Support (DEMO) |
| Technical Service Provider | `service@reefmarineelectronics.demo` | Reef Marine Electronics (DEMO) |
| Technical Service Provider | `support@pwaniinstrumentation.demo` | Pwani Marine Instrumentation (DEMO) |
| Candidate (Graduate Engineer) | `juma.otieno@candidate.demo` | Juma Otieno |
| Candidate (Marine Engineering Student) | `fatuma.hassan@candidate.demo` | Fatuma Hassan |
| Candidate (Experienced Technician) | `peter.kariuki@candidate.demo` | Peter Kariuki |
| Candidate (Cadet) | `halima.omar@candidate.demo` | Halima Omar |

Additional seeded candidates (`candidate5@candidate.demo` .. `candidate12@candidate.demo`, or named emails documented in `packages/database/prisma/seed.ts`) cover technicians, operations professionals, documentation specialists, and cadets.

## Common Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run `apps/web` and `apps/api` in development mode |
| `pnpm build` | Build shared packages, API, and Next.js frontend |
| `pnpm lint` | Run ESLint across workspace |
| `pnpm typecheck` | Run TypeScript type checking across workspace |
| `pnpm test` | Run unit tests |
| `pnpm test:integration` | Run API integration tests |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm db:migrate` | Create/apply development Prisma migrations |
| `pnpm db:seed` | Run idempotent demo seed script |
| `pnpm db:reset` | Reset local DB and re-apply migrations + seed |

## Production Deployment Notes

1. Set `NODE_ENV=production` and `ALLOW_DEMO_SEED=false`.
2. Provide strong cryptographic values for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `COOKIE_SECRET`.
3. Configure `CORS_ORIGIN` to the exact frontend origin and enable `COOKIE_SECURE=true` behind HTTPS.
4. Run `pnpm --filter @marinex/database prisma migrate deploy` before starting `apps/api`.
5. Build with `pnpm build` and start `apps/api` (`node dist/main.js`) and `apps/web` (`next start`).

