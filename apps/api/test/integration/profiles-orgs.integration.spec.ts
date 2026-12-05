import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Profiles, Organisations & Verification Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const candEmail = `cand.prof.${stamp}@marinex.test`;
  const empEmail = `emp.prof.${stamp}@marinex.test`;
  const emp2Email = `emp2.prof.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;
  });

  afterAll(async () => {
    await prisma.organisation.deleteMany({
      where: { members: { some: { user: { email: { in: [empEmail, emp2Email] } } } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [candEmail, empEmail, emp2Email] } },
    });
    await app.close();
  });

  it('allows candidate to update profile, add qualification, and submit verification while blocking employer access to /profiles/me', async () => {
    const candAgent = request.agent(app.getHttpServer());
    await candAgent
      .post('/api/v1/auth/register')
      .send({ email: candEmail, password: pw, fullName: 'Mombasa Candidate', role: 'CANDIDATE' })
      .expect(201);

    await candAgent
      .patch('/api/v1/profiles/me')
      .send({
        headline: 'Marine Diesel Graduate Engineer',
        bio: 'Graduate engineer experienced with coastal harbour tug maintenance logs.',
        location: 'Mombasa, Kenya',
        yearsExperience: 2,
        isPublic: true,
        seafarerNoticeAccepted: true,
        availabilityStatus: 'AVAILABLE',
      })
      .expect(200);

    const qualRes = await candAgent
      .post('/api/v1/profiles/me/qualifications')
      .send({
        title: 'BSc Marine Engineering',
        institution: 'Coastal Tech Demo',
        level: 'Bachelors',
        obtainedYear: 2024,
      })
      .expect(201);

    expect(qualRes.body.verificationStatus).toBe('PENDING');

    const verifRes = await candAgent
      .post('/api/v1/verification')
      .send({
        targetType: 'QUALIFICATION',
        targetId: qualRes.body.id,
        evidenceSummary: 'Uploaded academic transcript summary for review.',
      })
      .expect(201);

    expect(verifRes.body.status).toBe('PENDING');

    const empAgent = request.agent(app.getHttpServer());
    await empAgent
      .post('/api/v1/auth/register')
      .send({
        email: empEmail,
        password: pw,
        fullName: 'Employer One',
        role: 'EMPLOYER',
        organisationName: `Kilindini Test Org ${stamp}`,
      })
      .expect(201);

    await empAgent.get('/api/v1/profiles/me').expect(403);
  });

  it('enforces organisation ownership so non-members cannot edit another organisation', async () => {
    const empAgent = request.agent(app.getHttpServer());
    await empAgent
      .post('/api/v1/auth/login')
      .send({ email: empEmail, password: pw })
      .expect(200);

    const mine = await empAgent.get('/api/v1/organisations/mine').expect(200);
    const orgId = mine.body.data[0].organisation.id as string;

    const emp2Agent = request.agent(app.getHttpServer());
    await emp2Agent
      .post('/api/v1/auth/register')
      .send({
        email: emp2Email,
        password: pw,
        fullName: 'Employer Two',
        role: 'EMPLOYER',
        organisationName: `Other Test Org ${stamp}`,
      })
      .expect(201);

    await emp2Agent
      .patch(`/api/v1/organisations/${orgId}`)
      .send({ location: 'Hijacked Location' })
      .expect(403);
  });
});

