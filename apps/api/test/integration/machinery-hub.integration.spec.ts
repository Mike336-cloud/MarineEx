import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PasswordService } from '../../src/auth/password.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Machinery Knowledge Hub, Technical Assistance & AI Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const adminEmail = `admin.mach.${stamp}@marinex.test`;
  const contribEmail = `contrib.mach.${stamp}@marinex.test`;
  const otherEmail = `other.mach.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';
  let catId = '';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;

    const passwordService = app.get(PasswordService);
    const passwordHash = await passwordService.hash(pw);
    await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: 'Machinery Admin',
        role: 'ADMIN',
        status: 'ACTIVE',
        passwordHash,
      },
    });

    const cat = await prisma.machineryCategory.create({
      data: {
        code: `T${String(stamp).slice(-4)}`,
        name: `Test Propulsion ${stamp}`,
        slug: `test-propulsion-${stamp}`,
        description: 'Integration test category',
        displayOrder: 99,
      },
    });
    catId = cat.id;
  });

  afterAll(async () => {
    await prisma.technicalAssistanceRequest.deleteMany({
      where: { requester: { email: { in: [contribEmail, otherEmail] } } },
    });
    await prisma.knowledgeReview.deleteMany({
      where: { machinery: { categoryId: catId } },
    });
    await prisma.machinery.deleteMany({ where: { categoryId: catId } });
    await prisma.machineryCategory.deleteMany({ where: { id: catId } });
    await prisma.adminAction.deleteMany({ where: { admin: { email: adminEmail } } });
    await prisma.auditLog.deleteMany({
      where: { actor: { email: { in: [adminEmail, contribEmail, otherEmail] } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, contribEmail, otherEmail] } },
    });
    await app.close();
  });

  it('enforces contributor draft isolation, blocks self-approval, supports admin publish + RAG AI retrieval', async () => {
    const contribAgent = request.agent(app.getHttpServer());
    await contribAgent
      .post('/api/v1/auth/register')
      .send({
        email: contribEmail,
        password: pw,
        fullName: 'Marine Contributor',
        role: 'CANDIDATE',
      })
      .expect(201);

    // Contributor submits profile -> forced UNDER_REVIEW (never PUBLISHED)
    const contribRes = await contribAgent
      .post('/api/v1/machinery/contribute')
      .send({
        categoryId: catId,
        subcategory: 'Propulsion Test',
        name: `Test Propulsion Thruster ${stamp}`,
        classification: 'Azimuth Thruster',
        typicalEnvironment: 'Harbour tugs',
        summary: 'Educational summary explaining azimuth thruster propulsion steering concepts.',
        submitForReview: true,
      })
      .expect(201);

    const machId = contribRes.body.id as string;
    expect(contribRes.body.status).toBe('UNDER_REVIEW');

    // Public cannot view unpublished profile
    await request(app.getHttpServer()).get(`/api/v1/machinery/${machId}`).expect(403);

    // Contributor cannot approve own submission or access admin endpoints
    await contribAgent
      .post(`/api/v1/machinery/admin/items/${machId}/review`)
      .send({ decision: 'APPROVED', notes: 'Self approval attempt', publishNow: true })
      .expect(403);

    // Admin adds component + section, reviews and publishes
    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: pw })
      .expect(200);

    await adminAgent
      .post(`/api/v1/machinery/admin/items/${machId}/components`)
      .send({
        name: 'Azimuth Steering Drive',
        subsystem: 'Directional Control',
        purpose: 'Rotates thruster pod 360 degrees for harbour manoeuvring.',
        orderIndex: 1,
      })
      .expect(201);

    await adminAgent
      .put(`/api/v1/machinery/admin/items/${machId}/sections`)
      .send({
        sectionType: 'WORKING_PRINCIPLES',
        learningLevel: 'BEGINNER',
        title: 'How Azimuth Thrusters Work',
        content: 'An azimuth thruster rotates its propeller pod 360 degrees to steer without a separate rudder.',
        isGeneralEducational: true,
        orderIndex: 1,
      })
      .expect(200);

    const revRes = await adminAgent
      .post(`/api/v1/machinery/admin/items/${machId}/review`)
      .send({
        decision: 'APPROVED',
        notes: 'Verified general educational thruster profile.',
        publishNow: true,
      })
      .expect(201);

    expect(revRes.body.status).toBe('PUBLISHED');

    // Public search & detail now succeed
    const pubDetail = await request(app.getHttpServer())
      .get(`/api/v1/machinery/${machId}`)
      .expect(200);
    expect(pubDetail.body.name).toContain('Test Propulsion Thruster');
    expect(pubDetail.body.manufacturer).toBeNull();

    // Marine AI Assistant retrieves grounded citation from published profile
    const aiRes = await request(app.getHttpServer())
      .post('/api/v1/marine-ai/ask')
      .send({
        question: `How does Test Propulsion Thruster ${stamp} work?`,
        learningLevel: 'BEGINNER',
      })
      .expect(200);

    expect(aiRes.body.citations.length).toBeGreaterThan(0);
    expect(aiRes.body.citations[0].machineryId).toBe(machId);

    // Bulk import creates DRAFTs only
    const bulkRes = await adminAgent
      .post('/api/v1/machinery/admin/bulk-import')
      .send({
        items: [
          {
            categoryCode: `T${String(stamp).slice(-4)}`,
            subcategory: 'Bulk Sub',
            name: `Bulk Draft Unit ${stamp}`,
            classification: 'Test Machine',
            typicalEnvironment: 'Coastal yard',
            summary: 'Bulk imported test metadata shell pending verification review.',
          },
        ],
      })
      .expect(201);
    expect(bulkRes.body.importedCount).toBe(1);
    await request(app.getHttpServer()).get(`/api/v1/machinery/${bulkRes.body.ids[0]}`).expect(403);
  });

  it('protects private Technical Assistance requests and supports admin status transitions', async () => {
    const contribAgent = request.agent(app.getHttpServer());
    await contribAgent
      .post('/api/v1/auth/login')
      .send({ email: contribEmail, password: pw })
      .expect(200);

    const tarRes = await contribAgent
      .post('/api/v1/technical-assistance')
      .send({
        machineryName: 'Main Marine Diesel Engines',
        technicalCategory: 'Marine Propulsion',
        issueTitle: `Assistance Request ${stamp}`,
        description: 'Need verified educational training provider guidance for cadet attachment.',
        preferredContact: 'Email',
      })
      .expect(201);

    const tarId = tarRes.body.id as string;

    // Another user cannot view private assistance request
    const otherAgent = request.agent(app.getHttpServer());
    await otherAgent
      .post('/api/v1/auth/register')
      .send({ email: otherEmail, password: pw, fullName: 'Other User', role: 'CANDIDATE' })
      .expect(201);

    await otherAgent.get(`/api/v1/technical-assistance/${tarId}`).expect(403);

    // Admin updates status -> user receives notification
    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: pw })
      .expect(200);

    const upd = await adminAgent
      .patch(`/api/v1/technical-assistance/${tarId}/manage`)
      .send({
        status: 'UNDER_REVIEW',
        resolutionNotes: 'Reviewing accredited training pathways.',
      })
      .expect(200);
    expect(upd.body.status).toBe('UNDER_REVIEW');
  });
});

