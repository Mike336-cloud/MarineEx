# .agents — Persistent Project Instructions

This directory holds the authoritative project architecture, product requirements, database design, security rules, UI design system, testing strategy, pipeline phases, role personas, and living implementation status for **Maritime Talent & Technical Services Hub**.

## How to Use These Files

1. Always read `AGENTS.md` and this index first.
2. Review `IMPLEMENTATION_STATUS.md` to determine the current phase and open issues.
3. Read the active phase file in `.agents/phases/` before writing code.
4. Consult specialized role guides in `.agents/agents/` when designing schemas, endpoints, UI views, security controls, or test suites.
5. Update `IMPLEMENTATION_STATUS.md` and `DECISION_LOG.md` at the completion of each phase.

## Directory Map

| File | Purpose |
| --- | --- |
| `PROJECT_CONTEXT.md` | Purpose, target users, roles, business assumptions, scope boundaries |
| `ARCHITECTURE.md` | Monorepo, frontend, backend, DB, API, auth, logging, deployment |
| `PRODUCT_REQUIREMENTS.md` | Feature specs, user stories, rules, validation, acceptance criteria |
| `DATABASE_DESIGN.md` | Entities, relations, FKs, unique constraints, indexes, enums, migrations, seed |
| `SECURITY_RULES.md` | Auth, RBAC, password hashing, validation, uploads, rate limits, audit logs |
| `UI_DESIGN_SYSTEM.md` | Visual direction, palette, typography, components, responsive & a11y rules |
| `TESTING_STRATEGY.md` | Unit, integration, E2E workflows, security tests, CI gates |
| `DEVELOPMENT_PIPELINE.md` | Phase dependency graph and phase exit gates (00 to 13) |
| `IMPLEMENTATION_STATUS.md` | Living progress tracker across all phases |
| `DECISION_LOG.md` | Architectural and product decision records (ADRs) |
| `agents/*.md` | Domain-specific engineering checklists (`architect`, `backend`, `frontend`, `database`, `security`, `qa`) |
| `phases/*.md` | Step-by-step phase specifications (`00` through `13`) |

