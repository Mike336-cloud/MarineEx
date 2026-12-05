import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PasswordService } from '../../src/auth/password.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Admin & Notifications Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const stamp = Date.now();
  const adminEmail = `admin.int.${stamp}@marinex.test`;
  const candEmail = `cand.int.${stamp}@marinex.test`;
  const pw = 'ValidPass123!';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;

    const passwordService = app.get(PasswordService);
    const passwordHash = await passwordService.hash(pw);
    await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: 'Integration Admin',
        role: 'ADMIN',
        status: 'ACTIVE',
        passwordHash,
      },
    });
  });

  afterAll(async () => {
    await prisma.adminAction.deleteMany({
      where: { admin: { email: adminEmail } },
    });
    await prisma.auditLog.deleteMany({
      where: { actor: { email: { in: [adminEmail, candEmail] } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, candEmail] } },
    });
    await app.close();
  });

  it('blocks non-admin access to /admin/*, approves verification, notifies user, and writes audit log', async () => {
    const candAgent = request.agent(app.getHttpServer());
    await candAgent
      .post('/api/v1/auth/register')
      .send({ email: candEmail, password: pw, fullName: 'Admin Flow Candidate', role: 'CANDIDATE' })
      .expect(201);

    // Non-admin rejected with 403
    await candAgent.get('/api/v1/admin/overview').expect(403);

    const qualRes = await candAgent
      .post('/api/v1/profiles/me/qualifications')
      .send({
        title: 'BSc Naval Architecture',
        institution: 'Mombasa Maritime Demo',
        level: 'Bachelors',
        obtainedYear: 2024,
      })
      .expect(201);

    const verifRes = await candAgent
      .post('/api/v1/verification')
      .send({
        targetType: 'QUALIFICATION',
        targetId: qualRes.body.id,
        evidenceSummary: 'Academic certificate uploaded for verification review.',
      })
      .expect(201);

    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: pw })
      .expect(200);

    await adminAgent
      .post(`/api/v1/admin/verifications/${verifRes.body.id}/review`)
      .send({
        approve: true,
        reviewNotes: 'Verified against submitted transcript documentation.',
      })
      .expect(201);

    // Candidate receives notification and can mark it read
    const notifRes = await candAgent.get('/api/v1/notifications').expect(200);
    expect(
      notifRes.body.data.some((n: { type: string }) => n.type === 'VERIFICATION_UPDATE'),
    ).toBe(true);

    const notifId = notifRes.body.data[0].id as string;
    await candAgent.patch(`/api/v1/notifications/${notifId}/read`).expect(200);

    // Audit log recorded the approval
    const logsRes = await adminAgent.get('/api/v1/admin/audit-logs').expect(200);
    expect(
      logsRes.body.data.some(
        (l: { action: string; entityId: string }) =>
          l.action === 'VERIFICATION_VERIFIED' && l.entityId === qualRes.body.id,
      ),
    ).toBe(true);
  });
});

