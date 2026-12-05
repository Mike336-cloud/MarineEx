# Backend Engineer Role Guide

- All endpoints live under `/api/v1/...` with Swagger tags, operation summaries, and response descriptions.
- Controllers parse input, enforce `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(...)`, and delegate business logic to services.
- Never trust client-supplied `userId`, `organisationId`, `status`, or `verificationStatus`—derive actor identity from `@CurrentUser()` and verify ownership in the service layer.
- Wrap coupled state changes + `AuditLog` + `Notification` writes in `prisma.$transaction`.
- Catch and map Prisma errors cleanly; never expose stack traces or raw SQL errors.

