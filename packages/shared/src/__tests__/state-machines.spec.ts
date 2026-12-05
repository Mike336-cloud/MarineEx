import { describe, expect, it } from 'vitest';
import {
  ApplicationStatus,
  EngagementStatus,
  OpportunityStatus,
  ServiceRequestStatus,
} from '../enums';
import {
  canTransitionApplication,
  canTransitionEngagement,
  canTransitionOpportunity,
  canTransitionServiceRequest,
} from '../state-machines';

describe('Domain State Machines', () => {
  it('enforces valid opportunity transitions', () => {
    expect(canTransitionOpportunity(OpportunityStatus.DRAFT, OpportunityStatus.PUBLISHED)).toBe(true);
    expect(canTransitionOpportunity(OpportunityStatus.PUBLISHED, OpportunityStatus.PAUSED)).toBe(true);
    expect(canTransitionOpportunity(OpportunityStatus.CLOSED, OpportunityStatus.PUBLISHED)).toBe(false);
  });

  it('enforces valid application lifecycle transitions', () => {
    expect(canTransitionApplication(ApplicationStatus.SUBMITTED, ApplicationStatus.SHORTLISTED)).toBe(
      true,
    );
    expect(canTransitionApplication(ApplicationStatus.SUBMITTED, ApplicationStatus.ACCEPTED)).toBe(
      false,
    );
    expect(canTransitionApplication(ApplicationStatus.OFFERED, ApplicationStatus.ACCEPTED)).toBe(
      true,
    );
    expect(canTransitionApplication(ApplicationStatus.WITHDRAWN, ApplicationStatus.OFFERED)).toBe(
      false,
    );
  });

  it('enforces valid engagement transitions including revision loops', () => {
    expect(
      canTransitionEngagement(EngagementStatus.ACTIVE, EngagementStatus.SUBMITTED_FOR_REVIEW),
    ).toBe(true);
    expect(
      canTransitionEngagement(
        EngagementStatus.SUBMITTED_FOR_REVIEW,
        EngagementStatus.REVISION_REQUESTED,
      ),
    ).toBe(true);
    expect(
      canTransitionEngagement(
        EngagementStatus.REVISION_REQUESTED,
        EngagementStatus.SUBMITTED_FOR_REVIEW,
      ),
    ).toBe(true);
    expect(
      canTransitionEngagement(EngagementStatus.SUBMITTED_FOR_REVIEW, EngagementStatus.COMPLETED),
    ).toBe(true);
    expect(
      canTransitionEngagement(EngagementStatus.CANCELLED, EngagementStatus.ACTIVE),
    ).toBe(false);
  });

  it('enforces valid technical service request transitions', () => {
    expect(
      canTransitionServiceRequest(ServiceRequestStatus.OPEN, ServiceRequestStatus.ASSIGNED),
    ).toBe(true);
    expect(
      canTransitionServiceRequest(
        ServiceRequestStatus.PENDING_SIGN_OFF,
        ServiceRequestStatus.RESOLVED,
      ),
    ).toBe(true);
    expect(
      canTransitionServiceRequest(ServiceRequestStatus.RESOLVED, ServiceRequestStatus.OPEN),
    ).toBe(false);
  });
});

