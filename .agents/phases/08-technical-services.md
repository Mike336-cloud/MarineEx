# Phase 08 — Technical Services and Training

## Objective
Implement the Technical Liaison & Skills Continuity module (restricted requests, provider matching/responses, assignment, updates, organisation-approved resolution, reviewed knowledge records) and the Training Providers & Opportunities module.

## Required Inputs
- Phase 04 Organisations, Phase 03 Auth/RBAC

## Implementation Tasks
1. Backend `TechnicalServicesModule`: categories, request creation with sensitivity restriction, matching providers query, provider assignment proposal, employer selection, updates, authorised outcome resolution, knowledge record creation & approval workflow.
2. Backend `TrainingModule`: provider profiles, training opportunities, trainee applications, completion records.
3. Frontend pages: `/technical-services`, `/technical-services/[id]`, `/employer/technical-services`, `/services/requests`, `/training`, `/training/[id]`, `/training-provider/dashboard`.

## Acceptance Criteria
- Restricted technical details never leak to public or non-assigned users.
- Platform never auto-approves repair instructions or knowledge records.
- Training application & completion flows work end-to-end.

## Tests to Run
- Unit tests for provider matching & access-scope predicates.
- Integration tests for technical service lifecycle, restricted data isolation, and training flows.

## Handoff
Proceed to **Phase 09 — Administration**.

