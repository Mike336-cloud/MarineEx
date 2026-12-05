import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Engagements Integration (/api/v1/engagements)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const empEmail = `emp.eng.${stamp}@marinex.test`;
  const candEmail = `cand.eng.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';
  let skillId = '';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;
    const skill = await prisma.skill.upsert({
      where: { slug: `eng-skill-${stamp}` },
      update: {},
      create: { name: `Eng Skill ${stamp}`, slug: `eng-skill-${stamp}`, category: 'Marine' },
    });
    skillId = skill.id;
  });

  afterAll(async () => {
    await prisma.engagement.deleteMany({ where: { candidate: { email: candEmail } } });
    await prisma.application.deleteMany({ where: { candidate: { email: candEmail } } });
    await prisma.opportunity.deleteMany({ where: { createdBy: { email: empEmail } } });
    await prisma.organisation.deleteMany({
      where: { members: { some: { user: { email: empEmail } } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [empEmail, candEmail] } } });
    await prisma.skill.deleteMany({ where: { id: skillId } });
    await app.close();
  });

  it('completes full milestone -> deliverable -> revision -> resubmit -> complete -> review lifecycle', async () => {
    const empAgent = request.agent(app.getHttpServer());
    await empAgent
      .post('/api/v1/auth/register')
      .send({
        email: empEmail,
        password: pw,
        fullName: 'Eng Employer',
        role: 'EMPLOYER',
        organisationName: `Eng Org ${stamp}`,
      })
      .expect(201);

    const oppRes = await empAgent
      .post('/api/v1/opportunities')
      .send({
        title: `Engagement Lifecycle Role ${stamp}`,
        description: 'Deliver technical maintenance continuity checklist under senior supervision.',
        opportunityType: 'FREELANCE',
        location: 'Mombasa, Kenya',
        workMode: 'HYBRID',
        duration: '4 weeks',
        schedule: 'Milestone-based',
        compensationType: 'FIXED_PROJECT',
        compensationMin: 50000,
        compensationMax: 80000,
        currency: 'KES',
        applicationDeadline: '2027-07-01',
        qualificationRequirements: 'Marine technical background',
        deliverablesSummary: 'Approved checklist PDF',
        supervisionRequirements: 'Lead engineer review',
        safetyRequirements: 'Standard workshop safety',
        skillIds: [skillId],
        publishNow: true,
      })
      .expect(201);

    const candAgent = request.agent(app.getHttpServer());
    await candAgent
      .post('/api/v1/auth/register')
      .send({ email: candEmail, password: pw, fullName: 'Eng Candidate', role: 'CANDIDATE' })
      .expect(201);

    const appRes = await candAgent
      .post(`/api/v1/applications/opportunity/${oppRes.body.id}`)
      .send({
        coverNote: 'Ready to deliver structured maintenance continuity documentation.',
        relevantExperience: 'Prepared baseline vessel asset registers in Mombasa.',
        availabilityNote: 'Immediate',
        proposedBudget: 65000,
      })
      .expect(201);

    const appId = appRes.body.id as string;
    await empAgent
      .patch(`/api/v1/applications/${appId}/status`)
      .send({ status: 'SHORTLISTED' })
      .expect(200);
    await empAgent
      .patch(`/api/v1/applications/${appId}/status`)
      .send({ status: 'OFFERED', offerAmount: 65000 })
      .expect(200);

    const acceptRes = await candAgent
      .post(`/api/v1/applications/${appId}/respond-offer`)
      .send({ accept: true })
      .expect(201);

    const engId = acceptRes.body.engagement.id as string;

    // 1. Employer creates milestone
    const msRes = await empAgent
      .post(`/api/v1/engagements/${engId}/milestones`)
      .send({
        title: 'Baseline Checklist Draft',
        description: 'Initial draft of equipment maintenance matrix.',
        amount: 65000,
      })
      .expect(201);

    // Review before completion rejected
    await empAgent
      .post(`/api/v1/engagements/${engId}/reviews`)
      .send({ rating: 5, comment: 'Too early to review!' })
      .expect(400);

    // 2. Candidate submits deliverable
    const del1 = await candAgent
      .post(`/api/v1/engagements/${engId}/deliverables`)
      .send({
        milestoneId: msRes.body.id,
        title: 'Draft Matrix v1',
        description: 'Uploaded initial asset matrix and checklist items.',
      })
      .expect(201);

    // 3. Employer requests revision
    const revRes = await empAgent
      .post(`/api/v1/engagements/${engId}/request-revision`)
      .send({ deliverableId: del1.body.id, reviewNotes: 'Add serial reference column.' })
      .expect(201);
    expect(revRes.body.status).toBe('REVISION_REQUESTED');

    // 4. Candidate resubmits
    await candAgent
      .post(`/api/v1/engagements/${engId}/deliverables`)
      .send({
        milestoneId: msRes.body.id,
        title: 'Revised Matrix v2',
        description: 'Added serial reference column and verified notes.',
      })
      .expect(201);

    // 5. Employer approves completion
    const compRes = await empAgent
      .post(`/api/v1/engagements/${engId}/complete`)
      .send({ reviewNotes: 'Approved.' })
      .expect(201);
    expect(compRes.body.status).toBe('COMPLETED');

    // 6. Both submit review; duplicate review rejected
    await empAgent
      .post(`/api/v1/engagements/${engId}/reviews`)
      .send({ rating: 5, comment: 'Accurate and timely delivery.' })
      .expect(201);

    await empAgent
      .post(`/api/v1/engagements/${engId}/reviews`)
      .send({ rating: 4, comment: 'Duplicate review' })
      .expect(409);
  });
});

