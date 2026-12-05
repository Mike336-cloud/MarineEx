# PROJECT_CONTEXT.md

## Product Purpose

**Maritime Talent & Technical Services Hub** is a specialised B2B maritime marketplace and technical coordination platform inspired by Upwork's structured workflow. It connects maritime organisations (shipping operators, ship repair yards, marine logistics firms, port service contractors) with maritime talent (cadets, students, graduates, technicians, marine engineers, operations specialists, technical documentation specialists), training providers, and authorised technical service providers.

## Target Users & Ecosystem

Focused initially on a credible regional maritime ecosystem (demonstrated with fictional Mombasa and Kenyan coast entities):
- Maritime enterprises and port/vessel support organisations seeking qualified personnel, supervised placements, and technical services.
- Maritime learners, cadets, graduates, and experienced professionals building structured career profiles and applying for work or training.
- Accredited/recognised maritime training providers publishing courses, safety familiarisation, and practical placements.
- Authorised technical service providers coordinating vessel/equipment inspections, diagnostics, documentation, and maintenance liaison.
- Platform administrators moderating listings, reviewing verification evidence, resolving disputes, and auditing activity.

## Core Features

1. **Identity, Profiles & Verification**: Structured talent profiles (skills, qualifications, certificates, sea/workshop experience, portfolio, availability), organisation profiles with multi-member support, and admin-reviewed verification records.
2. **Maritime Talent Marketplace**: Multi-type opportunities (full-time, freelance, short-term contracts, graduate placements, internships/attachments, supervised practical placements, technical coordination), search/filtering, saved opportunities, applications/proposals, shortlisting, interviews, and offers.
3. **Structured Engagement Lifecycle**: Offer acceptance creates auditable engagements with milestones, deliverables, revision requests, completion sign-off, reviews, and dispute tracking.
4. **Technical Liaison & Skills Continuity**: Restricted technical service requests, provider matching/response, assignment, approved updates, organisation sign-off into resolution records, and reviewed knowledge records.
5. **Training Portal**: Training provider profiles, training opportunity listings, training applications, and completion records.
6. **Administration & Auditability**: User moderation, organisation & qualification verification queues, opportunity moderation, report/dispute resolution, category management, and immutable audit logs.
7. **Notifications**: In-app notification center with read/unread state plus pluggable email adapter (logging locally in dev).

## User Roles

- `CANDIDATE` — Maritime professional, technician, graduate, student, or cadet.
- `EMPLOYER` — Organisation owner/member posting opportunities, selecting talent, managing engagements, and creating technical service requests.
- `TRAINING_PROVIDER` — Organisation offering maritime training opportunities and recording completions.
- `SERVICE_PROVIDER` — Authorised technical service organisation responding to and executing technical service requests.
- `ADMIN` — Platform administrator overseeing verification, moderation, categories, disputes, and audit logs.

*(Note: Organisation-scoped actions also enforce `OrganisationMember` role permissions such as `OWNER`, `MANAGER`, `TECHNICAL_LEAD`, `MEMBER`.)*

## Business Model Assumptions

- B2B marketplace model connecting vetted organisations with talent and authorised technical vendors.
- Engagements record agreed compensation/budgets and milestone payment tracking records (`PaymentRecord` as structured accounting/ledger metadata; live payment gateway processing is out of MVP scope).
- Verification is evidence-backed and reviewed by administrators—never self-approved or automated as competency certification.

## Scope Boundaries & Disclaimers

- **Not a Certification Body**: Platform profiles, badges, and verification statuses confirm submitted evidence review only; they do not certify maritime competency or STCW compliance.
- **Not a Regulatory Authority**: Does not replace flag-state/port-state regulators, classification societies, or statutory inspections.
- **No Automated Safety-Critical Instructions**: Knowledge records and technical updates must never be AI-generated or auto-approved for safety-critical repairs; human technical sign-off is mandatory.

## MVP Definition vs. Future Features

- **MVP (Current Build)**: Full monorepo web + API + PostgreSQL/Prisma implementation covering auth, RBAC, profiles, verification, opportunities, applications, engagements with milestones/deliverables/reviews, technical service requests & knowledge records, training opportunities, notifications, admin console, deterministic Mombasa demo seed, and automated unit/integration/E2E tests.
- **Future Features (Post-MVP)**: Real-time WebSocket chat, live escrow/payment processor integration (M-Pesa/Stripe), S3/object-storage virus-scanned binary uploads, automated STCW registry API integrations, multi-currency FX conversion.

