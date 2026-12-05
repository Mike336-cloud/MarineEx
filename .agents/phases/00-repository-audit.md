# Phase 00 — Repository Audit and Planning

## Objective
Inspect the repository, establish persistent project instructions, architecture, requirements, database design, security rules, UI design system, testing strategy, pipeline, and decision log before writing application code.

## Required Inputs
- Master build prompt
- Current workspace directory (`/home/mike/Marinex`)

## Implementation Tasks
1. Audit `/home/mike/Marinex` and available system tools (`node`, `pnpm`, `docker`, `psql`).
2. Create `AGENTS.md`, `README.md`, `.env.example`.
3. Create `.agents/` core docs, role guides (`agents/*.md`), and phase specs (`phases/*.md`).

## Files Created
- `AGENTS.md`, `README.md`, `.env.example`
- `.agents/*.md`, `.agents/agents/*.md`, `.agents/phases/*.md`

## Acceptance Criteria
- All required persistent documentation files exist and are internally consistent.
- Repository audit findings (empty directory, Node 24, pnpm 9, PostgreSQL 18 cluster status) are recorded.

## Verification
- Confirm directory tree matches required instruction structure.

## Handoff
Proceed to **Phase 01 — Foundation**.

