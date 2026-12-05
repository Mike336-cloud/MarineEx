# Phase 06 — Applications

## Objective
Implement candidate applications and proposals, duplicate active application prevention, withdrawal, employer review, shortlisting, interviews, rejections, and offer issuance.

## Required Inputs
- Phase 05 Opportunities

## Implementation Tasks
1. Backend `ApplicationsModule`: apply with proposal, duplicate active guard, withdraw, employer list/filter, shortlist toggle, status transition endpoints.
2. Frontend pages: `/candidate/applications`, `/employer/opportunities/[id]/applications`, `/employer/applications`, `/employer/shortlist`, `/employer/candidates/[id]`.

## Acceptance Criteria
- Duplicate active applications return `409`.
- Invalid status transitions return `400`.
- Only the owning employer can shortlist, reject, or send offers.

## Tests to Run
- Unit tests for application state machine.
- Integration tests for apply, duplicate block, withdraw, shortlist, offer, and `403` isolation.

## Handoff
Proceed to **Phase 07 — Engagements**.

