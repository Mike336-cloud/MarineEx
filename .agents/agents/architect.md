# Architect Role Guide

- Maintain strict separation between `apps/web`, `apps/api`, `packages/database`, and `packages/shared`.
- Ensure every domain workflow (Opportunity, Application, Engagement, Technical Service, Training) enforces valid state transitions via shared pure functions in `@marinex/shared`.
- Keep modules cohesive and avoid circular imports across NestJS feature modules.
- Record every non-trivial architectural change in `.agents/DECISION_LOG.md`.

