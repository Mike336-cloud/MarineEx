import {
  ApplicationStatus,
  EngagementStatus,
  MachineryKnowledgeStatus,
  OpportunityStatus,
  ServiceRequestStatus,
  TechnicalAssistanceStatus,
} from './enums';

export const OPPORTUNITY_TRANSITIONS: Record<OpportunityStatus, readonly OpportunityStatus[]> = {
  [OpportunityStatus.DRAFT]: [OpportunityStatus.PUBLISHED, OpportunityStatus.CANCELLED],
  [OpportunityStatus.PUBLISHED]: [
    OpportunityStatus.PAUSED,
    OpportunityStatus.CLOSED,
    OpportunityStatus.CANCELLED,
  ],
  [OpportunityStatus.PAUSED]: [
    OpportunityStatus.PUBLISHED,
    OpportunityStatus.CLOSED,
    OpportunityStatus.CANCELLED,
  ],
  [OpportunityStatus.CLOSED]: [],
  [OpportunityStatus.CANCELLED]: [],
};

export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  [ApplicationStatus.SUBMITTED]: [
    ApplicationStatus.UNDER_REVIEW,
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.UNDER_REVIEW]: [
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.SHORTLISTED]: [
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.OFFERED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.INTERVIEW]: [
    ApplicationStatus.OFFERED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.OFFERED]: [
    ApplicationStatus.ACCEPTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ],
  [ApplicationStatus.ACCEPTED]: [],
  [ApplicationStatus.REJECTED]: [],
  [ApplicationStatus.WITHDRAWN]: [],
};

export const ENGAGEMENT_TRANSITIONS: Record<EngagementStatus, readonly EngagementStatus[]> = {
  [EngagementStatus.PENDING_ACCEPTANCE]: [
    EngagementStatus.ACTIVE,
    EngagementStatus.CANCELLED,
  ],
  [EngagementStatus.ACTIVE]: [
    EngagementStatus.SUBMITTED_FOR_REVIEW,
    EngagementStatus.CANCELLED,
    EngagementStatus.DISPUTED,
  ],
  [EngagementStatus.SUBMITTED_FOR_REVIEW]: [
    EngagementStatus.REVISION_REQUESTED,
    EngagementStatus.COMPLETED,
    EngagementStatus.DISPUTED,
  ],
  [EngagementStatus.REVISION_REQUESTED]: [
    EngagementStatus.SUBMITTED_FOR_REVIEW,
    EngagementStatus.CANCELLED,
    EngagementStatus.DISPUTED,
  ],
  [EngagementStatus.COMPLETED]: [EngagementStatus.DISPUTED],
  [EngagementStatus.CANCELLED]: [],
  [EngagementStatus.DISPUTED]: [EngagementStatus.ACTIVE, EngagementStatus.COMPLETED, EngagementStatus.CANCELLED],
};

export const SERVICE_REQUEST_TRANSITIONS: Record<
  ServiceRequestStatus,
  readonly ServiceRequestStatus[]
> = {
  [ServiceRequestStatus.OPEN]: [ServiceRequestStatus.MATCHING, ServiceRequestStatus.ASSIGNED, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.MATCHING]: [ServiceRequestStatus.ASSIGNED, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.ASSIGNED]: [ServiceRequestStatus.IN_PROGRESS, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.IN_PROGRESS]: [
    ServiceRequestStatus.PENDING_SIGN_OFF,
    ServiceRequestStatus.CANCELLED,
  ],
  [ServiceRequestStatus.PENDING_SIGN_OFF]: [
    ServiceRequestStatus.RESOLVED,
    ServiceRequestStatus.IN_PROGRESS,
  ],
  [ServiceRequestStatus.RESOLVED]: [],
  [ServiceRequestStatus.CANCELLED]: [],
};

export function canTransition<T extends string>(
  map: Record<T, readonly T[]>,
  from: T,
  to: T,
): boolean {
  return map[from].includes(to);
}

export function canTransitionOpportunity(from: OpportunityStatus, to: OpportunityStatus): boolean {
  return canTransition(OPPORTUNITY_TRANSITIONS, from, to);
}

export function canTransitionApplication(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return canTransition(APPLICATION_TRANSITIONS, from, to);
}

export function canTransitionEngagement(from: EngagementStatus, to: EngagementStatus): boolean {
  return canTransition(ENGAGEMENT_TRANSITIONS, from, to);
}

export function canTransitionServiceRequest(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  return canTransition(SERVICE_REQUEST_TRANSITIONS, from, to);
}

export const MACHINERY_KNOWLEDGE_TRANSITIONS: Record<
  MachineryKnowledgeStatus,
  readonly MachineryKnowledgeStatus[]
> = {
  [MachineryKnowledgeStatus.DRAFT]: [
    MachineryKnowledgeStatus.UNDER_REVIEW,
    MachineryKnowledgeStatus.ARCHIVED,
  ],
  [MachineryKnowledgeStatus.UNDER_REVIEW]: [
    MachineryKnowledgeStatus.VERIFIED,
    MachineryKnowledgeStatus.NEEDS_UPDATE,
    MachineryKnowledgeStatus.DRAFT,
    MachineryKnowledgeStatus.ARCHIVED,
  ],
  [MachineryKnowledgeStatus.VERIFIED]: [
    MachineryKnowledgeStatus.PUBLISHED,
    MachineryKnowledgeStatus.NEEDS_UPDATE,
    MachineryKnowledgeStatus.ARCHIVED,
  ],
  [MachineryKnowledgeStatus.PUBLISHED]: [
    MachineryKnowledgeStatus.NEEDS_UPDATE,
    MachineryKnowledgeStatus.ARCHIVED,
  ],
  [MachineryKnowledgeStatus.NEEDS_UPDATE]: [
    MachineryKnowledgeStatus.UNDER_REVIEW,
    MachineryKnowledgeStatus.DRAFT,
    MachineryKnowledgeStatus.ARCHIVED,
  ],
  [MachineryKnowledgeStatus.ARCHIVED]: [MachineryKnowledgeStatus.DRAFT],
};

export const TECHNICAL_ASSISTANCE_TRANSITIONS: Record<
  TechnicalAssistanceStatus,
  readonly TechnicalAssistanceStatus[]
> = {
  [TechnicalAssistanceStatus.SUBMITTED]: [
    TechnicalAssistanceStatus.UNDER_REVIEW,
    TechnicalAssistanceStatus.AWAITING_INFORMATION,
    TechnicalAssistanceStatus.ASSIGNED,
    TechnicalAssistanceStatus.CLOSED,
  ],
  [TechnicalAssistanceStatus.UNDER_REVIEW]: [
    TechnicalAssistanceStatus.AWAITING_INFORMATION,
    TechnicalAssistanceStatus.ASSIGNED,
    TechnicalAssistanceStatus.RESOLVED,
    TechnicalAssistanceStatus.CLOSED,
  ],
  [TechnicalAssistanceStatus.AWAITING_INFORMATION]: [
    TechnicalAssistanceStatus.UNDER_REVIEW,
    TechnicalAssistanceStatus.ASSIGNED,
    TechnicalAssistanceStatus.CLOSED,
  ],
  [TechnicalAssistanceStatus.ASSIGNED]: [
    TechnicalAssistanceStatus.AWAITING_INFORMATION,
    TechnicalAssistanceStatus.RESOLVED,
    TechnicalAssistanceStatus.CLOSED,
  ],
  [TechnicalAssistanceStatus.RESOLVED]: [
    TechnicalAssistanceStatus.CLOSED,
    TechnicalAssistanceStatus.UNDER_REVIEW,
  ],
  [TechnicalAssistanceStatus.CLOSED]: [],
};

export function canTransitionMachineryStatus(
  from: MachineryKnowledgeStatus,
  to: MachineryKnowledgeStatus,
): boolean {
  return canTransition(MACHINERY_KNOWLEDGE_TRANSITIONS, from, to);
}

export function canTransitionTechnicalAssistance(
  from: TechnicalAssistanceStatus,
  to: TechnicalAssistanceStatus,
): boolean {
  return canTransition(TECHNICAL_ASSISTANCE_TRANSITIONS, from, to);
}

