# Phase 07 — Engagements

## Objective
Implement offer acceptance -> engagement creation, milestones, deliverables, revision requests, completion approval, payment record tracking, disputes, and post-completion reviews.

## Required Inputs
- Phase 06 Applications

## Implementation Tasks
1. Backend `EngagementsModule` with transactional offer acceptance -> `Engagement` creation (`ACTIVE` / `PENDING_ACCEPTANCE`), milestone CRUD, deliverable submit, revision request, resubmit, complete, dispute, and review submission.
2. Frontend pages: `/candidate/engagements`, `/candidate/engagements/[id]`, `/employer/engagements`, `/employer/engagements/[id]`.

## Acceptance Criteria
- Complete engagement lifecycle transitions cleanly with audit logs.
- Reviews permitted only after `COMPLETED` and limited to one per reviewer per engagement.

## Tests to Run
- Unit tests for engagement state transitions and completion guards.
- Integration tests for milestone -> deliverable -> revision -> resubmit -> complete -> review.

## Handoff
Proceed to **Phase 08 — Technical Services and Training**.

