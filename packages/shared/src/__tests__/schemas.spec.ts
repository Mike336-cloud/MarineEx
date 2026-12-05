import { describe, expect, it } from 'vitest';
import {
  CreateApplicationSchema,
  CreateOpportunitySchema,
  CreateTechnicalServiceRequestSchema,
  RegisterSchema,
  UserRole,
} from '../index';

describe('Shared Zod Validation Schemas', () => {
  it('blocks ADMIN self-registration and weak passwords', () => {
    const adminAttempt = RegisterSchema.safeParse({
      email: 'bad@marinex.test',
      password: 'ValidPass123',
      fullName: 'Bad Actor',
      role: UserRole.ADMIN,
    });
    expect(adminAttempt.success).toBe(false);

    const weakPw = RegisterSchema.safeParse({
      email: 'cand@marinex.test',
      password: 'weak',
      fullName: 'Valid Name',
      role: UserRole.CANDIDATE,
    });
    expect(weakPw.success).toBe(false);
  });

  it('validates opportunity required fields and positive proposal budgets', () => {
    const missingSkills = CreateOpportunitySchema.safeParse({
      title: 'Marine Engineer Placement',
      description: 'Supervised coastal placement in Mombasa with structured logbooks.',
      opportunityType: 'GRADUATE_OPPORTUNITY',
      location: 'Mombasa',
      workMode: 'ONSITE',
      duration: '6 months',
      schedule: 'Mon-Fri',
      compensationType: 'STIPEND',
      applicationDeadline: '2027-06-30',
      qualificationRequirements: 'Marine Engineering degree',
      deliverablesSummary: 'Weekly logbooks',
      supervisionRequirements: 'Senior engineer',
      safetyRequirements: 'PPE',
      skillIds: [],
    });
    expect(missingSkills.success).toBe(false);

    const negBudget = CreateApplicationSchema.safeParse({
      coverNote: 'Strong experience in marine diesel maintenance.',
      relevantExperience: '2 years coastal support',
      availabilityNote: 'Immediate',
      proposedBudget: -500,
    });
    expect(negBudget.success).toBe(false);
  });

  it('defaults technical service request sensitivity to RESTRICTED_ORG', () => {
    const parsed = CreateTechnicalServiceRequestSchema.parse({
      categoryId: 'cat-1',
      title: 'AIS Antenna Signal Check',
      description: 'Harbour craft experiencing intermittent AIS shore reception.',
      equipmentType: 'AIS Transponder',
      urgency: 'MEDIUM',
      location: 'Mombasa Harbour',
      requiredExpertise: 'Marine Electronics Technician',
    });
    expect(parsed.sensitivityLevel).toBe('RESTRICTED_ORG');
  });
});

