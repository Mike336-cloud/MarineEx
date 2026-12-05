# DATABASE_DESIGN.md

## Overview

Relational PostgreSQL database managed via Prisma ORM (`packages/database/prisma/schema.prisma`).

## Entities by Domain

### 1. Core Identity
- `Role`: Reference/lookup table (`CANDIDATE`, `EMPLOYER`, `TRAINING_PROVIDER`, `SERVICE_PROVIDER`, `ADMIN`) + `UserRole` enum on `User` for fast RBAC checks.
- `User`: Account credentials (`email`, `passwordHash`), `fullName`, `role`, `status` (`ACTIVE`, `SUSPENDED`, `PENDING_VERIFICATION`), `emailVerifiedAt`, `lastLoginAt`, `deletedAt` (soft delete only for user account deactivation).
- `UserSession`: Hashed refresh token tracking for session rotation and revocation.
- `PasswordResetToken`: Hashed one-time reset token with expiration and `usedAt`.
- `UserProfile`: 1:1 with `User` (`headline`, `bio`, `location`, `phone`, `yearsExperience`, `cadetsLevel`, `seafarerNoticeAccepted`, `isPublic`).
- `Organisation`: Maritime company, training centre, or service provider (`name`, `slug`, `type`, `registrationNumber`, `location`, `website`, `description`, `verificationStatus`, `isDemo`).
- `OrganisationMember`: Joins `User` and `Organisation` with `memberRole` (`OWNER`, `MANAGER`, `TECHNICAL_LEAD`, `MEMBER`), unique on `(organisationId, userId)`.
- `VerificationRecord`: Verification submissions for organisations, user identity, or qualifications (`targetType`, `targetId`, `status`, `evidenceSummary`, `evidenceUrl`, `reviewerId`, `reviewNotes`, `reviewedAt`).

### 2. Skills & Career Evidence
- `Skill`: Canonical skill catalog (`name`, `slug`, `category`).
- `UserSkill`: Joins `UserProfile` and `Skill` (`proficiency`, `yearsUsed`), unique on `(profileId, skillId)`.
- `Qualification`: Formal academic/maritime qualification (`title`, `institution`, `level`, `obtainedYear`, `verificationStatus`).
- `Certificate`: Maritime/safety certificate (`name`, `issuingBody`, `certificateNumber`, `issuedAt`, `expiresAt`, `verificationStatus`, `evidenceUrl`).
- `ExperienceRecord`: Sea/shore/workshop history (`title`, `organisationName`, `vesselOrFacilityType`, `startDate`, `endDate`, `isCurrent`, `description`).
- `PortfolioItem`: Work/documentation/project sample (`title`, `summary`, `projectUrl`, `category`, `completedAt`).
- `Availability`: Candidate availability (`status`, `availableFrom`, `preferredWorkMode`, `hoursPerWeek`, `notes`).

### 3. Marketplace
- `Opportunity`: Job/freelance/placement/training-adjacent work (`organisationId`, `createdById`, `title`, `slug`, `description`, `opportunityType`, `location`, `workMode`, `duration`, `schedule`, `compensationType`, `compensationMin`, `compensationMax`, `currency`, `applicationDeadline`, `qualificationRequirements`, `deliverablesSummary`, `supervisionRequirements`, `safetyRequirements`, `status`, `moderationStatus`).
- `OpportunitySkill`: Joins `Opportunity` and `Skill` (`isRequired`), unique on `(opportunityId, skillId)`.
- `OpportunityAttachment`: Metadata for attached briefs/specs (`fileName`, `fileUrl`, `mimeType`, `sizeBytes`).
- `Application`: Candidate application to an opportunity (`opportunityId`, `candidateId`, `status`, `coverNote`, `relevantExperience`, `availabilityNote`, `reviewedById`, `decidedAt`).
- `Proposal`: 1:1/1:N detailed proposal terms (`applicationId`, `proposedBudget`, `currency`, `estimatedDuration`, `approachSummary`).
- `SavedOpportunity`: Candidate bookmark (`userId`, `opportunityId`), unique on `(userId, opportunityId)`.
- `Shortlist`: Employer shortlist note (`opportunityId`, `applicationId`, `addedById`, `notes`), unique on `(opportunityId, applicationId)`.

### 4. Work Engagement
- `Engagement`: Formal work agreement (`opportunityId`, `applicationId`, `organisationId`, `candidateId`, `title`, `scope`, `agreedAmount`, `currency`, `compensationType`, `status`, `startedAt`, `completedAt`).
- `EngagementMilestone`: Structured milestone (`engagementId`, `title`, `description`, `dueDate`, `amount`, `orderIndex`, `status`).
- `Deliverable`: Candidate submission (`engagementId`, `milestoneId`, `submittedById`, `title`, `description`, `artifactUrl`, `status`, `reviewNotes`, `reviewedById`, `reviewedAt`).
- `Review`: Post-completion rating (`engagementId`, `reviewerId`, `revieweeUserId`, `revieweeOrgId`, `rating`, `comment`), unique on `(engagementId, reviewerId)`.
- `Dispute`: Formal dispute (`engagementId`, `raisedById`, `reason`, `details`, `status`, `resolutionNotes`, `resolvedById`, `resolvedAt`).
- `PaymentRecord`: Structured compensation/milestone payment tracking (`engagementId`, `milestoneId`, `amount`, `currency`, `status`, `referenceCode`, `recordedAt`).

### 5. Technical Service Coordination
- `TechnicalServiceCategory`: Categorised service taxonomy (`name`, `slug`, `description`, `isActive`).
- `TechnicalServiceRequest`: Request created by an organisation (`organisationId`, `createdById`, `categoryId`, `title`, `description`, `restrictedDetails`, `equipmentType`, `urgency`, `location`, `requiredExpertise`, `sensitivityLevel`, `status`).
- `TechnicalServiceAssignment`: Provider response & selection (`requestId`, `providerOrgId`, `responderId`, `proposalSummary`, `estimatedTimeline`, `status`, `assignedAt`).
- `TechnicalServiceUpdate`: Coordination updates (`requestId`, `assignmentId`, `authorId`, `summary`, `isApprovedUpdate`, `createdAt`).
- `TechnicalServiceResolution`: Confirmed outcome (`requestId`, `approvedById`, `outcomeSummary`, `safetySignoffConfirmed`, `resolvedAt`).
- `KnowledgeRecord`: Reviewed continuity record (`categoryId`, `resolutionId`, `sourceOrgId`, `authorId`, `title`, `problemSummary`, `approvedResolutionSummary`, `reviewStatus`, `accessScope`, `approvedById`, `approvedAt`).

### 6. Training
- `TrainingProvider`: Provider profile linked to `Organisation` (`organisationId`, `accreditationNotes`, `specialties`, `isVerified`).
- `TrainingOpportunity`: Course/familiarisation listing (`providerId`, `title`, `description`, `requirements`, `location`, `deliveryMode`, `startDate`, `endDate`, `capacity`, `feeAmount`, `currency`, `status`).
- `TrainingApplication`: Trainee enrollment application (`trainingOpportunityId`, `applicantId`, `motivation`, `status`), unique on `(trainingOpportunityId, applicantId)`.
- `TrainingRecord`: Recorded completion (`trainingOpportunityId`, `traineeId`, `recordedById`, `completionStatus`, `completedAt`, `certificateRef`, `notes`).

### 7. Platform Operations
- `Notification`: User notifications (`userId`, `type`, `title`, `body`, `linkUrl`, `isRead`, `readAt`, `metadataJson`).
- `Message`: Contextual thread message (`senderId`, `recipientId`, `contextType`, `contextId`, `body`, `readAt`).
- `AuditLog`: Immutable action audit log (`actorId`, `action`, `entityType`, `entityId`, `metadataJson`, `ipAddress`, `createdAt`).
- `Report`: User-submitted moderation report (`reporterId`, `targetType`, `targetId`, `reason`, `details`, `status`, `resolvedById`, `resolutionNotes`).
- `AdminAction`: Formal administrative action (`adminId`, `actionType`, `targetType`, `targetId`, `reason`, `metadataJson`, `createdAt`).

## Key Constraints & Indexes

- Unique constraints: `User.email`, `Organisation.slug`, `Skill.slug`, `TechnicalServiceCategory.slug`, `OrganisationMember(organisationId, userId)`, `UserSkill(profileId, skillId)`, `OpportunitySkill(opportunityId, skillId)`, `SavedOpportunity(userId, opportunityId)`, `Shortlist(opportunityId, applicationId)`, `Review(engagementId, reviewerId)`, `TrainingApplication(trainingOpportunityId, applicantId)`.
- Active duplicate application prevention enforced in service transaction + indexed lookup on `Application(opportunityId, candidateId, status)`.
- Indexes on `Opportunity(status, opportunityType, workMode, createdAt)`, `Application(candidateId, status)`, `Engagement(organisationId, candidateId, status)`, `TechnicalServiceRequest(status, urgency, categoryId)`, `Notification(userId, isRead, createdAt)`, `AuditLog(entityType, entityId, createdAt)`.

## Migration & Seed Strategy

- All schema changes must be captured via `prisma migrate dev` (locally) and applied via `prisma migrate deploy` (CI/prod).
- `packages/database/prisma/seed.ts` uses deterministic upserts (`upsert` on unique email/slug/deterministic IDs) so repeated runs are idempotent.
- Seed execution aborts immediately if `NODE_ENV === 'production'` or `ALLOW_DEMO_SEED !== 'true'`.

