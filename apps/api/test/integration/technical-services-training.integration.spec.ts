import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Technical Services & Training Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const empEmail = `emp.ts.${stamp}@marinex.test`;
  const spEmail = `sp.ts.${stamp}@marinex.test`;
  const tpEmail = `tp.trn.${stamp}@marinex.test`;
  const candEmail = `cand.trn.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';
  let catId = '';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;
    const cat = await prisma.technicalServiceCategory.upsert({
      where: { slug: `test-cat-${stamp}` },
      update: {},
      create: {
        name: `Test Electronics ${stamp}`,
        slug: `test-cat-${stamp}`,
        description: 'Test category',
      },
    });
    catId = cat.id;
  });

  afterAll(async () => {
    await prisma.knowledgeRecord.deleteMany({ where: { categoryId: catId } });
    await prisma.technicalServiceRequest.deleteMany({ where: { categoryId: catId } });
    await prisma.trainingOpportunity.deleteMany({
      where: { provider: { organisation: { members: { some: { user: { email: tpEmail } } } } } },
    });
    await prisma.organisation.deleteMany({
      where: { members: { some: { user: { email: { in: [empEmail, spEmail, tpEmail] } } } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [empEmail, spEmail, tpEmail, candEmail] } },
    });
    await prisma.technicalServiceCategory.deleteMany({ where: { id: catId } });
    await app.close();
  });

  it('completes technical service coordination workflow while redacting restrictedDetails publicly', async () => {
    const empAgent = request.agent(app.getHttpServer());
    await empAgent
      .post('/api/v1/auth/register')
      .send({
        email: empEmail,
        password: pw,
        fullName: 'TS Employer',
        role: 'EMPLOYER',
        organisationName: `TS Org ${stamp}`,
      })
      .expect(201);

    const reqRes = await empAgent
      .post('/api/v1/technical-services/requests')
      .send({
        categoryId: catId,
        title: `Radar Calibration Check ${stamp}`,
        description: 'Requesting authorised radar calibration verification during berth stay.',
        restrictedDetails: 'CONFIDENTIAL BERTH ACCESS CODE 7788',
        equipmentType: 'Marine X-Band Radar',
        urgency: 'HIGH',
        location: 'Kilindini, Mombasa',
        requiredExpertise: 'Authorised Marine Electronics Specialist',
        sensitivityLevel: 'RESTRICTED_ORG',
      })
      .expect(201);

    const reqId = reqRes.body.id as string;

    // Public viewer cannot see restrictedDetails
    const pubDetail = await request(app.getHttpServer())
      .get(`/api/v1/technical-services/requests/${reqId}`)
      .expect(200);
    expect(pubDetail.body.restrictedDetails).toBeNull();

    // Service provider responds
    const spAgent = request.agent(app.getHttpServer());
    await spAgent
      .post('/api/v1/auth/register')
      .send({
        email: spEmail,
        password: pw,
        fullName: 'TS Provider',
        role: 'SERVICE_PROVIDER',
        organisationName: `TS Provider Org ${stamp}`,
      })
      .expect(201);

    const respRes = await spAgent
      .post(`/api/v1/technical-services/requests/${reqId}/respond`)
      .send({
        proposalSummary: 'Authorised calibration bench and technician ready in Mombasa.',
        estimatedTimeline: '2 days',
      })
      .expect(201);

    // Employer assigns provider
    await empAgent
      .post(`/api/v1/technical-services/requests/${reqId}/assign`)
      .send({ assignmentId: respRes.body.id })
      .expect(201);

    // Assigned provider can now see restrictedDetails and log update
    const spDetail = await spAgent
      .get(`/api/v1/technical-services/requests/${reqId}`)
      .expect(200);
    expect(spDetail.body.restrictedDetails).toBe('CONFIDENTIAL BERTH ACCESS CODE 7788');

    await spAgent
      .post(`/api/v1/technical-services/requests/${reqId}/updates`)
      .send({
        summary: 'Calibration inspection completed and alignment parameters documented.',
        readyForSignOff: true,
      })
      .expect(201);

    // Provider cannot self-resolve; employer authorised representative resolves
    await spAgent
      .post(`/api/v1/technical-services/requests/${reqId}/resolve`)
      .send({
        outcomeSummary: 'Should fail because provider cannot approve own resolution.',
        safetySignoffConfirmed: true,
      })
      .expect(403);

    const resolveRes = await empAgent
      .post(`/api/v1/technical-services/requests/${reqId}/resolve`)
      .send({
        outcomeSummary: 'Authorised port electronics lead confirmed calibration within tolerance.',
        safetySignoffConfirmed: true,
        createKnowledgeRecord: true,
        knowledgeTitle: `Radar Calibration Checklist ${stamp}`,
      })
      .expect(201);

    expect(resolveRes.body.safetySignoffConfirmed).toBe(true);
  });

  it('supports training opportunity creation, candidate application, admission, and completion recording', async () => {
    const tpAgent = request.agent(app.getHttpServer());
    await tpAgent
      .post('/api/v1/auth/register')
      .send({
        email: tpEmail,
        password: pw,
        fullName: 'Training Provider Rep',
        role: 'TRAINING_PROVIDER',
        organisationName: `Training Org ${stamp}`,
      })
      .expect(201);

    const trnRes = await tpAgent
      .post('/api/v1/training')
      .send({
        title: `Harbour Safety Workshop ${stamp}`,
        description: 'Practical safety familiarisation course for maritime cadets and entrants.',
        requirements: 'Basic maritime orientation',
        location: 'Nyali, Mombasa',
        deliveryMode: 'PRACTICAL_WORKSHOP',
        startDate: '2027-05-01',
        endDate: '2027-05-05',
        capacity: 20,
        feeAmount: 10000,
        currency: 'KES',
      })
      .expect(201);

    const candAgent = request.agent(app.getHttpServer());
    const candReg = await candAgent
      .post('/api/v1/auth/register')
      .send({ email: candEmail, password: pw, fullName: 'Training Candidate', role: 'CANDIDATE' })
      .expect(201);

    const applyRes = await candAgent
      .post(`/api/v1/training/${trnRes.body.id}/apply`)
      .send({ motivation: 'Preparing for supervised workshop placement in Mombasa.' })
      .expect(201);

    await tpAgent
      .patch(`/api/v1/training/applications/${applyRes.body.id}`)
      .send({ status: 'ADMITTED' })
      .expect(200);

    const recRes = await tpAgent
      .post(`/api/v1/training/${trnRes.body.id}/records`)
      .send({
        traineeId: candReg.body.user.id,
        certificateRef: `CERT-${stamp}`,
        notes: 'Completed practical workshop attendance.',
      })
      .expect(201);

    expect(recRes.body.completionStatus).toBe('COMPLETED');
  });
});

