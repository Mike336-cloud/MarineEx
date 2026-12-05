# Machinery Knowledge Hub Database Schema

All tables are defined in `packages/database/prisma/schema.prisma` using PostgreSQL via Prisma ORM and migrated in `20261205094834_add_machinery_knowledge_hub`.

## Entity Overview

| Model | Purpose | Key Constraints & Relations |
| --- | --- | --- |
| `MachineryCategory` | Top-level A–E taxonomy | `code`, `name`, `slug` unique; links `Machinery[]` |
| `MachineryManufacturer` | Verified OEM registry | `name`, `slug` unique; nullable on `Machinery` (`manufacturerId` null displays `"Not yet verified"`) |
| `MachineryModel` | Verified OEM machinery models | Unique `[manufacturerId, modelName]`; links optional `Machinery` |
| `Machinery` | Core machinery knowledge entity | Status enum `MachineryKnowledgeStatus` (`DRAFT`, `UNDER_REVIEW`, `VERIFIED`, `PUBLISHED`, `NEEDS_UPDATE`, `ARCHIVED`); `authorId`, optional `reviewerId`, `reviewedAt`, `publishedAt` |
| `MachineryApplication` | Operational sector use cases | Cascade delete on `Machinery` (`industrySector`, `applicationTitle`, `description`) |
| `MachineryComponent` | Searchable major components/subsystems | Cascade delete on `Machinery`; indexed by `[machineryId, orderIndex]` and `name` |
| `MachineryKnowledgeSection` | Progressive 3-level explanations | Unique `[machineryId, sectionType, learningLevel]` (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`) |
| `MachineryResource` | External manuals, standards, brochures | `verificationStatus`, `status`, `sourceAuthority`, `resourceType`, `isOfficialManufacturer` |
| `MachinerySkill` | Links machinery to platform `Skill` taxonomy | Unique `[machineryId, skillId]` |
| `MachineryTrainingLink` | Links machinery to `TrainingOpportunity` | Unique `[machineryId, trainingOpportunityId]` |
| `KnowledgeReview` | Editorial review audit trail | `decision` (`APPROVED`, `REJECTED`, `CHANGES_REQUESTED`), `notes`, `reviewerId` |
| `KnowledgeVersion` | Snapshot version history | Unique `[machineryId, versionNumber]`, stores `snapshotJson` & `changeSummary` |
| `TechnicalLiaison` | Authorised specialists linked to `User` & optional `Organisation` | Unique `userId`, `specialties`, `isVerified`, `isActive` |
| `TechnicalAssistanceRequest` | Private troubleshooting & OEM documentation requests | `status` (`SUBMITTED`, `UNDER_REVIEW`, `AWAITING_INFORMATION`, `ASSIGNED`, `RESOLVED`, `CLOSED`), `requesterId`, optional `liaisonId`, optional `machineryId` |

## Cross-Integration with Core Marinex Tables

- `User` connects to authored machinery (`MachineryAuthor`), reviewed machinery (`MachineryReviewer`), resource submissions, knowledge reviews, knowledge versions, optional `TechnicalLiaison` record, and submitted `TechnicalAssistanceRequest`s.
- `Organisation` connects to `TechnicalLiaison[]` for verified partner technical organisations.
- `Skill` and `TrainingOpportunity` link directly to machinery profiles so users navigating technical articles can discover matching maritime talent skills and Mombasa training programmes.

