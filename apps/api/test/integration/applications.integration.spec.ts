import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Applications Integration (/api/v1/applications)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const empEmail = `emp.app.${stamp}@marinex.test`;
  const otherEmpEmail = `emp2.app.${stamp}@marinex.test`;
  const candEmail = `cand.app.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';
  let skillId = '';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;
    const skill = await prisma.skill.upsert({
      where: { slug: `app-skill-${stamp}` },
      update: {},
      create: { name: `App Skill ${stamp}`, slug: `app-skill-${stamp}`, category: 'Marine' },
    });
    skillId = skill.id;
  });

  afterAll(async () => {
    await prisma.engagement.deleteMany({
      where: { candidate: { email: candEmail } },
    });
    await prisma.application.deleteMany({
      where: { candidate: { email: candEmail } },
    });
    await prisma.opportunity.deleteMany({
      where: { createdBy: { email: empEmail } },
    });
    await prisma.organisation.deleteMany({
      where: { members: { some: { user: { email: { in: [empEmail, otherEmpEmail] } } } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [empEmail, otherEmpEmail, candEmail] } },
    });
    await prisma.skill.deleteMany({ where: { id: skillId } });
    await app.close();
  });

  it('enforces duplicate application guard, employer isolation, state transitions, and offer acceptance -> engagement', async () => {
    const empAgent = request.agent(app.getHttpServer());
    await empAgent
      .post('/api/v1/auth/register')
      .send({
        email: empEmail,
        password: pw,
        fullName: 'App Employer',
        role: 'EMPLOYER',
        organisationName: `App Org ${stamp}`,
      })
      .expect(201);

    const oppRes = await empAgent
      .post('/api/v1/opportunities')
      .send({
        title: `Marine Technical Liaison ${stamp}`,
        description: 'Coordinate maintenance documentation and equipment handover logs.',
        opportunityType: 'TECHNICAL_COORDINATION',
        location: 'Mombasa, Kenya',
        workMode: 'ONSITE',
        duration: '4 weeks',
        schedule: 'Mon-Fri',
        compensationType: 'FIXED_PROJECT',
        compensationMin: 90000,
        compensationMax: 120000,
        currency: 'KES',
        applicationDeadline: '2027-07-01',
        qualificationRequirements: 'Marine diploma or engineering background',
        deliverablesSummary: 'Completed documentation package',
        supervisionRequirements: 'Senior engineer sign-off',
        safetyRequirements: 'Harbour safety orientation',
        skillIds: [skillId],
        publishNow: true,
      })
      .expect(201);

    const oppId = oppRes.body.id as string;

    const candAgent = request.agent(app.getHttpServer());
    await candAgent
      .post('/api/v1/auth/register')
      .send({ email: candEmail, password: pw, fullName: 'App Candidate', role: 'CANDIDATE' })
      .expect(201);

    const applyRes = await candAgent
      .post(`/api/v1/applications/opportunity/${oppId}`)
      .send({
        coverNote: 'I have 3 years of marine technical documentation experience in Mombasa.',
        relevantExperience: 'Maintained equipment handover matrices for coastal support craft.',
        availabilityNote: 'Available immediately',
        proposedBudget: 100000,
      })
      .expect(201);

    const appId = applyRes.body.id as string;

    // Duplicate application blocked
    await candAgent
      .post(`/api/v1/applications/opportunity/${oppId}`)
      .send({
        coverNote: 'Duplicate attempt should fail with conflict status code.',
        relevantExperience: 'Marine documentation experience.',
        availabilityNote: 'Immediate',
      })
      .expect(409);

    // Other employer blocked
    const otherEmpAgent = request.agent(app.getHttpServer());
    await otherEmpAgent
      .post('/api/v1/auth/register')
      .send({
        email: otherEmpEmail,
        password: pw,
        fullName: 'Other Employer',
        role: 'EMPLOYER',
        organisationName: `Other App Org ${stamp}`,
      })
      .expect(201);

    await otherEmpAgent.get(`/api/v1/applications/opportunity/${oppId}`).expect(403);

    // Invalid jump SUBMITTED -> OFFERED rejected
    await empAgent
      .patch(`/api/v1/applications/${appId}/status`)
      .send({ status: 'OFFERED' })
      .expect(400);

    // Valid SUBMITTED -> SHORTLISTED -> OFFERED
    await empAgent
      .patch(`/api/v1/applications/${appId}/status`)
      .send({ status: 'SHORTLISTED' })
      .expect(200);

    await empAgent
      .patch(`/api/v1/applications/${appId}/status`)
      .send({ status: 'OFFERED', offerAmount: 105000 })
      .expect(200);

    // Candidate accepts offer -> creates engagement
    const acceptRes = await candAgent
      .post(`/api/v1/applications/${appId}/respond-offer`)
      .send({ accept: true })
      .expect(201);

    expect(acceptRes.body.application.status).toBe('ACCEPTED');
    expect(acceptRes.body.engagement.status).toBe('ACTIVE');
  });
});

