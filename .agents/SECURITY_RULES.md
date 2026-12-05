# SECURITY_RULES.md

## 1. Authentication & Session Security

- Passwords hashed with `bcryptjs` (salt rounds = 12) or Argon2id; plaintext passwords are never stored, returned in DTOs, or logged.
- Access tokens (15m) and Refresh tokens (7d) are signed with separate cryptographic secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`) and delivered strictly via `HttpOnly`, `SameSite=Lax`, `Path=/` cookies (`Secure=true` in production).
- Never store JWTs or session tokens in `localStorage` or `sessionStorage`.
- Refresh tokens are tracked via SHA-256 hash in `UserSession` and rotated on refresh; logout revokes the session immediately.

## 2. Authorization & Ownership Enforcement

- Every protected endpoint requires `JwtAuthGuard` and explicit `@Roles(...)` or authenticated user ownership validation.
- Service layer must verify resource ownership before reads/writes:
  - Candidate owns `UserProfile`, `Application` (for candidate actions), `SavedOpportunity`, `Notification`.
  - Organisation member (`OrganisationMember`) owns `Opportunity`, `Shortlist`, `TechnicalServiceRequest` (requester side), `Engagement` (employer side).
  - Assigned `ServiceProvider` member owns response/update actions on assigned `TechnicalServiceAssignment`.
  - `ADMIN` actions restricted exclusively to `ADMIN` role.
- UI role checks are purely cosmetic; backend guards and service ownership checks are mandatory.

## 3. Input Validation & Data Hygiene

- Global NestJS `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) and/or Zod schema validation strips unexpected fields (preventing mass assignment of `role`, `verificationStatus`, `status`, etc.).
- Strict DTOs separate user-editable fields from server-managed fields (`id`, `createdAt`, `verificationStatus`, `moderationStatus`).

## 4. File Upload Restrictions

- Validate allowed MIME types (PDF, PNG, JPEG, DOCX) and enforce `MAX_UPLOAD_BYTES` (5 MB default).
- Store sanitized filenames (UUID-based) outside executable source directories; never execute uploaded files or trust client-supplied filenames/paths (prevent path traversal).

## 5. Rate Limiting & Abuse Protection

- Global `@nestjs/throttler` rate limiting (default 100 req/min/IP).
- Stricter rate limits on `/api/v1/auth/login`, `/api/v1/auth/register`, and `/api/v1/auth/forgot-password` (15 req/min/IP).

## 6. Sensitive Technical Information & Privacy

- `TechnicalServiceRequest.restrictedDetails` and `CONFIDENTIAL_PARTIES` knowledge records are never returned in public/unauthenticated endpoints or to non-assigned providers.
- Candidate private fields (phone, exact email) are redacted in public talent search and shown only to the user, admins, or organisations with an active application/engagement relationship.
- Seeded demo credentials must never be seeded when `NODE_ENV=production`.

## 7. Audit Logging & Vulnerability Protections

- Security-relevant events (login failure/success, password reset, verification review, opportunity moderation, engagement completion/dispute, admin actions) emit `AuditLog` entries.
- Helmet HTTP security headers enabled on `apps/api`; strict CORS `origin` allowlist with `credentials: true`.
- Parameterized queries exclusively via Prisma ORM (preventing SQL injection).
- React automatic escaping + no unsafe `dangerouslySetInnerHTML` (preventing XSS).
- Standardized error filter hides stack traces and Prisma internals in production responses.

