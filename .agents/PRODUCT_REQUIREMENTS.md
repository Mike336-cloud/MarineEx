# PRODUCT_REQUIREMENTS.md

Every core feature is specified below with user stories, business rules, permissions, validation, error conditions, and acceptance criteria.

## 1. Authentication & Account Lifecycle

- **User Story**: As a maritime professional, organisation representative, or administrator, I want to register, sign in, sign out, and reset my password securely so my workspace and data are protected.
- **Business Rules**:
  - Registration allowed for `CANDIDATE`, `EMPLOYER`, `TRAINING_PROVIDER`, `SERVICE_PROVIDER`. `ADMIN` accounts cannot be self-registered.
  - Suspended accounts (`isActive = false` or `status = SUSPENDED`) cannot log in or refresh sessions.
  - Password reset tokens expire in 1 hour and are single-use.
- **Validation**: Valid email, strong password (>= 8 chars, mixed case + number/symbol), full name (2-100 chars), allowed self-registration role.
- **Error Conditions**: Duplicate email (`409`), invalid credentials (`401`), suspended account (`403`), expired/invalid reset token (`400`).
- **Acceptance Criteria**: Cookies set as `HttpOnly`; protected endpoints reject unauthenticated calls with `401`; logout revokes session cookie.

## 2. Candidate Profiles, Skills, Qualifications & Portfolio

- **User Story**: As a maritime candidate, I want to showcase my maritime background, skills, qualifications, certificates, experience, portfolio, and availability so employers can evaluate me accurately.
- **Business Rules**:
  - Candidates manage only their own profile, skills, qualifications, certificates, experience, portfolio, and availability.
  - Qualifications/certificates start with `PENDING` verification status; candidates cannot self-verify.
  - Profiles must explicitly show a disclaimer that platform listings do not constitute statutory competency certification.
- **Validation**: Required headline, bio length bounds, valid proficiency levels (`BEGINNER`..`EXPERT`), non-negative experience years, valid issue/expiry dates (`expiryDate > issueDate` when both provided).
- **Acceptance Criteria**: Candidate CRUD works end-to-end; public/employer talent directory filters by skill, location, and availability without leaking private contact/email unless authorized.

## 3. Organisations & Verification

- **User Story**: As an employer, training provider, or technical service provider, I want to create and manage my organisation profile, invite members, and submit verification evidence.
- **Business Rules**:
  - Organisation owners/managers can update org details and invite existing users by email as `OrganisationMember`.
  - Verification starts `UNVERIFIED` -> `PENDING` when evidence is submitted -> `VERIFIED` or `REJECTED` only by `ADMIN`.
- **Acceptance Criteria**: Only org members with appropriate role (`OWNER`/`MANAGER`) can edit org or manage members; non-admins receive `403` on verification approval endpoints.

## 4. Maritime Marketplace (Opportunities)

- **User Story**: As an employer, I want to publish structured maritime opportunities (jobs, freelance, short-term contracts, internships, cadetships, supervised placements, technical coordination) and manage their lifecycle.
- **Business Rules**:
  - Statuses: `DRAFT`, `PUBLISHED`, `PAUSED`, `CLOSED`, `CANCELLED`.
  - Valid transitions enforced by state machine (e.g., `CLOSED` cannot transition directly back to `PUBLISHED` unless reopened via explicit allowed path or restricted—see `shared` state map: `DRAFT -> PUBLISHED|CANCELLED`, `PUBLISHED -> PAUSED|CLOSED|CANCELLED`, `PAUSED -> PUBLISHED|CLOSED|CANCELLED`).
  - Only `PUBLISHED` opportunities appear in public search and accept applications.
  - Required fields: title, description, opportunityType, required skills, qualificationRequirements, location, workMode, duration, schedule, compensationType, compensation range/amount (where applicable), applicationDeadline, deliverables, supervisionRequirements, safetyRequirements.
- **Acceptance Criteria**: Employers can create, edit, publish, pause, and close only their organisation's opportunities; public users can search, filter (type, workMode, location, skill, keyword), paginate, and view details.

## 5. Applications, Proposals & Employer Selection

- **User Story**: As a candidate, I want to apply to published opportunities with a proposal, skills explanation, availability, and optional budget, and track/withdraw my application. As an employer, I want to review, shortlist, interview, reject, and send offers to applicants.
- **Business Rules**:
  - Duplicate active applications (`SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `INTERVIEW`, `OFFERED`, `ACCEPTED`) by the same candidate to the same opportunity are rejected (`409`).
  - Candidates can only withdraw applications in pre-acceptance states (`SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `INTERVIEW`, `OFFERED`).
  - Employers can only view/manage applications for opportunities owned by their organisation.
  - Status transitions follow strict allowed edges:
    - `SUBMITTED` -> `UNDER_REVIEW` | `SHORTLISTED` | `REJECTED` | `WITHDRAWN`
    - `UNDER_REVIEW` -> `SHORTLISTED` | `INTERVIEW` | `REJECTED` | `WITHDRAWN`
    - `SHORTLISTED` -> `INTERVIEW` | `OFFERED` | `REJECTED` | `WITHDRAWN`
    - `INTERVIEW` -> `OFFERED` | `REJECTED` | `WITHDRAWN`
    - `OFFERED` -> `ACCEPTED` | `REJECTED` | `WITHDRAWN`
- **Acceptance Criteria**: Invalid state transitions return `400`; candidate accepting an `OFFERED` application atomically transitions application to `ACCEPTED` and creates an `Engagement` in `PENDING_ACCEPTANCE` or `ACTIVE` (specifically: offer creates `PENDING_ACCEPTANCE` engagement or accepting offer activates engagement—let's keep exact workflow crisp: Employer sends offer -> `Application.OFFERED` + `Engagement.PENDING_ACCEPTANCE` OR Candidate accepts offer -> `Application.ACCEPTED` & `Engagement` created/activated! Let's check Workflow 2 & 3:
  - Workflow 2: Employer sends offer -> Candidate accepts the offer.
  - Workflow 3: Engagement is created -> Employer creates milestone -> Candidate submits deliverable -> Employer requests revision -> Candidate resubmits -> Employer approves completion -> Review is submitted.
  - So: When Employer sends offer (`OFFERED`), an engagement offer record/terms exist; when Candidate accepts the offer (`ACCEPTED`), `Engagement` is created in `ACTIVE` (or created in `PENDING_ACCEPTANCE` on offer and transitioned to `ACTIVE` on candidate accept—having `PENDING_ACCEPTANCE` on offer or allowing candidate accept to move `PENDING_ACCEPTANCE -> ACTIVE` is super clean and exercises `PENDING_ACCEPTANCE` status too!). Let's support both `PENDING_ACCEPTANCE` (when created by offer/direct contract) -> `ACTIVE` (when candidate accepts) -> `SUBMITTED_FOR_REVIEW` -> `REVISION_REQUESTED` -> `SUBMITTED_FOR_REVIEW` -> `COMPLETED`! That satisfies every status in Section 9 & Workflow 2/3.

## 6. Engagements, Milestones, Deliverables & Reviews

- **User Story**: As an employer and candidate, we want to track active engagements via milestones, deliverable submissions, revision requests, completion approvals, and post-completion reviews.
- **Business Rules**:
  - Engagement statuses: `PENDING_ACCEPTANCE`, `ACTIVE`, `SUBMITTED_FOR_REVIEW`, `REVISION_REQUESTED`, `COMPLETED`, `CANCELLED`, `DISPUTED`.
  - Employer creates milestones; candidate submits deliverables against engagement/milestone (moves engagement to `SUBMITTED_FOR_REVIEW`); employer requests revision (`REVISION_REQUESTED`) with notes or approves completion (`COMPLETED`).
  - Only parties to a `COMPLETED` engagement may submit a `Review`, max one review per reviewer per engagement.
  - Either party may raise a `Dispute` (moves engagement to `DISPUTED`, handled by Admin).
- **Acceptance Criteria**: Ownership checked on every endpoint; audit log records milestone approvals, completion, and disputes.

## 7. Technical Services & Skills Continuity Module

- **User Story**: As a maritime organisation, I want to submit a technical service request with equipment context and restricted sensitivity flags, receive proposals from authorised service providers, assign a provider, track approved updates, confirm resolution, and optionally publish a reviewed knowledge record.
- **Business Rules**:
  - Requests include category, title, description, equipmentType, urgency, location, requiredExpertise, and `sensitivityLevel` (`PUBLIC_SUMMARY`, `RESTRICTED_ORG`, `CONFIDENTIAL_PARTIES`).
  - Restricted technical details (`restrictedDetails`) are visible only to the requesting organisation, the assigned service provider, and admins—never exposed publicly.
  - Provider submits assignment/response -> Organisation selects & assigns provider -> Provider logs `TechnicalServiceUpdate` -> Authorised organisation representative confirms outcome -> `TechnicalServiceResolution` created -> Optional `KnowledgeRecord` created with `REVIEW_PENDING` -> Reviewed and `APPROVED` by authorised reviewer before visibility.
  - Platform never auto-generates or auto-approves repair instructions.
- **Acceptance Criteria**: Unauthorized users cannot view `restrictedDetails` or approve resolutions; complete 12-step technical service lifecycle works.

## 8. Training Portal

- **User Story**: As a training provider, I want to publish maritime training opportunities, review trainee applications, and issue completion records.
- **Business Rules**: Only `TRAINING_PROVIDER` orgs (or admins) can create/manage training opportunities; candidates can apply and track training records.

## 9. Administration & Moderation

- **User Story**: As a platform administrator, I want to moderate users and opportunities, verify organisations and qualifications, resolve reports/disputes, manage categories, and inspect audit logs.
- **Business Rules**:
  - Every admin action writes an immutable `AdminAction` and `AuditLog` entry with actor ID, target type/ID, reason, and timestamp.
  - Admins cannot silently mutate completed engagement terms without an explicit audit trail.

## 10. Notifications

- **User Story**: As any authenticated user, I want to receive timely in-app notifications for applications, shortlists, offers, engagement milestones, technical service updates, training updates, and verification changes.
- **Business Rules**: Users can list and mark only their own notifications as read. Email adapter dispatches or logs locally in dev.

