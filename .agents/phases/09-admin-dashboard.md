# Phase 09 — Administration

## Objective
Implement the Administrator dashboard and backend APIs for user moderation, organisation verification, qualification/certificate review, opportunity moderation, reports/disputes resolution, category management, and audit log inspection.

## Required Inputs
- Phases 03–08

## Implementation Tasks
1. Backend `AdminModule` strictly guarded by `@Roles('ADMIN')` with transactional `AdminAction` + `AuditLog` persistence.
2. Frontend `/admin` dashboard and subpages: users, verifications, qualifications, opportunities, reports & disputes, categories, audit logs.

## Acceptance Criteria
- Non-admin roles receive `403` on all `/api/v1/admin/*` routes.
- Every verification, suspension, moderation, and dispute decision creates an immutable `AuditLog` and triggers user notifications.

## Tests to Run
- Integration tests for all admin queues and RBAC rejection for non-admin accounts.

## Handoff
Proceed to **Phase 10 — Notifications**.

