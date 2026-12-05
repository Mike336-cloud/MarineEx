# Phase 04 — User Profiles and Organisations

## Objective
Implement candidate profile management (skills, qualifications, certificates, experience, portfolio, availability), organisation profiles with multi-member management, verification evidence submission, and public talent discovery.

## Required Inputs
- Phase 03 Auth & RBAC

## Implementation Tasks
1. Backend `UsersModule`, `ProfilesModule`, `SkillsModule`, `OrganisationsModule`, `VerificationModule`, `UploadsModule`.
2. Enforce strict ownership checks (candidate edits only own profile; org `OWNER`/`MANAGER` edits org & members; no self-verification).
3. Frontend pages: `/talent`, `/talent/[id]`, `/candidate/profile`, `/candidate/skills`, `/candidate/portfolio`, `/employer/organisation`, `/employer/settings`.

## Acceptance Criteria
- Candidates manage their complete career profile and upload permitted evidence metadata/files.
- Employers manage organisation profile and members and submit verification requests.
- Talent directory filters cleanly and redacts private contact data.

## Tests to Run
- Integration tests for profile/org CRUD, ownership rejection (`403`), and verification submission.

## Handoff
Proceed to **Phase 05 — Marketplace**.

