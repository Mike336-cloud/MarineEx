# Phase 10 — Notifications

## Objective
Implement in-app notifications, unread counts, mark-read/mark-all-read endpoints, workflow event dispatchers, and pluggable email notification adapter logging locally in development.

## Required Inputs
- Phases 05–09 workflow events

## Implementation Tasks
1. Backend `NotificationsModule` + `EmailService` abstraction (`console` in dev, SMTP-ready).
2. Wire notification triggers across application submission, shortlist, offer, engagement milestones/deliverables/revisions/completion, technical service updates/resolutions, training updates, and admin verification decisions.
3. Frontend notification bell badge + `/candidate/notifications`, `/employer/notifications`, and shared notification center page.

## Acceptance Criteria
- Workflow events generate accurate DB notifications and log dev emails cleanly.
- Users can view and mark only their own notifications read.

## Tests to Run
- Integration tests verifying notification generation and ownership isolation.

## Handoff
Proceed to **Phase 11 — Frontend Polish**.

