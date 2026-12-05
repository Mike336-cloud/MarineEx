# Phase 11 — Frontend Polish

## Objective
Audit and refine all public, candidate, employer, provider, and admin pages for design consistency, responsiveness, accessibility, loading/empty/error states, and functional completeness.

## Required Inputs
- `.agents/UI_DESIGN_SYSTEM.md`, all implemented `apps/web` routes

## Implementation Tasks
1. Ensure all required public pages (`/`, `/about`, `/opportunities`, `/opportunities/[id]`, `/talent`, `/training`, `/technical-services`, `/login`, `/register`, `/privacy`, `/terms`) and role workspaces are complete.
2. Audit mobile (`375px`), tablet (`768px`), and desktop (`1280px`) layouts.
3. Verify keyboard navigation, form labels, ARIA attributes, disclaimers, and zero dead buttons.

## Acceptance Criteria
- Every page has working loading, empty, error, and success states.
- `pnpm --filter @marinex/web lint` and `typecheck` pass with zero errors.

## Tests to Run
- Visual/DOM checks during Playwright runs and `pnpm --filter @marinex/web build`.

## Handoff
Proceed to **Phase 12 — Testing**.

