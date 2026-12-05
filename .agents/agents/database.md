# Database Designer Role Guide

- Define normalized relational models in `packages/database/prisma/schema.prisma` with explicit foreign keys and `onDelete` semantics.
- Enforce uniqueness via `@@unique` (e.g., `(organisationId, userId)`, `(engagementId, reviewerId)`, `(userId, opportunityId)`).
- Add composite indexes for marketplace filtering, application lookups, notifications, and audit logs.
- Use `prisma migrate dev` for schema evolution and keep `seed.ts` strictly idempotent (`upsert`).
- Never seed demo accounts when `NODE_ENV === 'production'` or `ALLOW_DEMO_SEED !== 'true'`.

