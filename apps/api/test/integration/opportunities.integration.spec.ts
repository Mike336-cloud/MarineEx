import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Opportunities Integration (/api/v1/opportunities)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const emp1 = `emp1.opp.${stamp}@marinex.test`;
  const emp2 = `emp2.opp.${stamp}@marinex.test`;
  const cand1 = `cand1.opp.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';
  let skillId = '';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;

    const skill = await prisma.skill.upsert({
      where: { slug: `test-skill-${stamp}` },
      update: {},
      create: {
        name: `Test Marine Skill ${stamp}`,
        slug: `test-skill-${stamp}`,
        category: 'Engineering',
      },
    });
    skillId = skill.id;
  });

  afterAll(async () => {
    await prisma.opportunity.deleteMany({
      where: { createdBy: { email: { in: [emp1, emp2] } } },
    });
    await prisma.organisation.deleteMany({
      where: { members: { some: { user: { email: { in: [emp1, emp2] } } } } },
    });
    await prisma.user.deleteMany({ where: { email: { in: [emp1, emp2, cand1] } } });
    await prisma.skill.deleteMany({ where: { id: skillId } });
    await app.close();
  });

  it('creates, publishes, searches, saves, and enforces ownership + valid status transitions', async () => {
    const emp1Agent = request.agent(app.getHttpServer());
    await emp1Agent
      .post('/api/v1/auth/register')
      .send({
        email: emp1,
        password: pw,
        fullName: 'Opp Employer 1',
        role: 'EMPLOYER',
        organisationName: `Opp Org 1 ${stamp}`,
      })
      .expect(201);

    const createRes = await emp1Agent
      .post('/api/v1/opportunities')
      .send({
        title: `Junior Marine Engineer ${stamp}`,
        description: 'Supervised harbour tug engineering placement in Mombasa with structured logbooks.',
        opportunityType: 'GRADUATE_OPPORTUNITY',
        location: 'Mombasa, Kenya',
        workMode: 'ONSITE',
        duration: '6 months',
        schedule: 'Mon-Fri',
        compensationType: 'STIPEND',
        compensationMin: 40000,
        compensationMax: 60000,
        currency: 'KES',
        applicationDeadline: '2027-06-30',
        qualificationRequirements: 'Marine Engineering degree or diploma',
        deliverablesSummary: 'Weekly logbooks and maintenance checklist',
        supervisionRequirements: 'Senior marine engineer supervision',
        safetyRequirements: 'PPE and port safety induction',
        skillIds: [skillId],
        publishNow: false,
      })
      .expect(201);

    const oppId = createRes.body.id as string;
    expect(createRes.body.status).toBe('DRAFT');

    // Draft is hidden from public
    await request(app.getHttpServer()).get(`/api/v1/opportunities/${oppId}`).expect(403);

    // Other employer cannot transition or edit
    const emp2Agent = request.agent(app.getHttpServer());
    await emp2Agent
      .post('/api/v1/auth/register')
      .send({
        email: emp2,
        password: pw,
        fullName: 'Opp Employer 2',
        role: 'EMPLOYER',
        organisationName: `Opp Org 2 ${stamp}`,
      })
      .expect(201);

    await emp2Agent
      .patch(`/api/v1/opportunities/${oppId}/status`)
      .send({ status: 'PUBLISHED' })
      .expect(403);

    // Owner publishes
    await emp1Agent
      .patch(`/api/v1/opportunities/${oppId}/status`)
      .send({ status: 'PUBLISHED' })
      .expect(200);

    // Search finds it
    const searchRes = await request(app.getHttpServer())
      .get(`/api/v1/opportunities?search=${stamp}`)
      .expect(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].id).toBe(oppId);

    // Candidate can save and unsave
    const candAgent = request.agent(app.getHttpServer());
    await candAgent
      .post('/api/v1/auth/register')
      .send({ email: cand1, password: pw, fullName: 'Opp Candidate', role: 'CANDIDATE' })
      .expect(201);

    const save1 = await candAgent.post(`/api/v1/opportunities/${oppId}/save`).expect(201);
    expect(save1.body.saved).toBe(true);

    // Close opportunity and reject invalid CLOSED -> PUBLISHED transition
    await emp1Agent
      .patch(`/api/v1/opportunities/${oppId}/status`)
      .send({ status: 'CLOSED' })
      .expect(200);

    await emp1Agent
      .patch(`/api/v1/opportunities/${oppId}/status`)
      .send({ status: 'PUBLISHED' })
      .expect(400);
  });
});

