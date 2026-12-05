# Security Engineer Role Guide

- Enforce `HttpOnly`, `SameSite=Lax` cookies for access and refresh JWTs; never expose tokens to `localStorage`.
- Enforce rate limiting on auth endpoints and global throttling via `@nestjs/throttler`.
- Enforce strict RBAC and resource ownership checks on every read/write of private data (applications, engagements, restricted technical service details, admin queues).
- Validate upload MIME types and byte limits; sanitize file paths.
- Never allow self-verification of qualifications or organisations, and never allow auto-approval of safety-critical repair or knowledge records.

