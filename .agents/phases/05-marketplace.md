# Phase 05 — Marketplace

## Objective
Implement the maritime opportunity marketplace: posting, editing, status lifecycle (`DRAFT`, `PUBLISHED`, `PAUSED`, `CLOSED`, `CANCELLED`), search, filtering, pagination, sorting, and saved opportunities.

## Required Inputs
- Phase 04 Organisations & Skills

## Implementation Tasks
1. Backend `OpportunitiesModule` with full DTO validation, state transition checks, and employer/public scopes.
2. Saved opportunities toggle & list for candidates.
3. Frontend pages: `/opportunities`, `/opportunities/[id]`, `/candidate/saved`, `/employer/opportunities`, `/employer/opportunities/new`, `/employer/opportunities/[id]/edit`.

## Acceptance Criteria
- Public search filters by keyword, type, work mode, location, and skill with real pagination.
- Only owning organisation members can create/edit/transition their opportunities.

## Tests to Run
- Unit tests for opportunity state transitions.
- Integration tests for create, publish, filter, save, and ownership enforcement.

## Handoff
Proceed to **Phase 06 — Applications**.

