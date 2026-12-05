import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EmailService } from '../../src/common/services/email.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp } from './test-helpers';

describe('Auth Integration (/api/v1/auth)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const testEmail = `cand.auth.${Date.now()}@marinex.test`;
  const testPassword = 'ValidPass123!';

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    prisma = ctx.prisma;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await app.close();
  });

  it('rejects self-registration as ADMIN', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `admin.bad.${Date.now()}@marinex.test`,
        password: testPassword,
        fullName: 'Bad Actor',
        role: 'ADMIN',
      })
      .expect(400);
  });

  it('registers a candidate, sets HttpOnly cookies, and rejects duplicate email', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
        fullName: 'Test Candidate',
        role: 'CANDIDATE',
      })
      .expect(201);

    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.user.role).toBe('CANDIDATE');
    expect(res.body.user.passwordHash).toBeUndefined();

    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.includes('marinex_access=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.includes('marinex_refresh=') && c.includes('HttpOnly'))).toBe(true);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
        fullName: 'Duplicate',
        role: 'CANDIDATE',
      })
      .expect(409);
  });

  it('requires authentication on /auth/me and succeeds with valid cookie', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/v1/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(200);

    const me = await agent.get('/api/v1/auth/me').expect(200);
    expect(me.body.user.email).toBe(testEmail);

    await agent.post('/api/v1/auth/refresh').expect(200);
    await agent.post('/api/v1/auth/logout').expect(200);
    await agent.get('/api/v1/auth/me').expect(401);
  });

  it('supports forgot-password and one-time reset-password', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: testEmail })
      .expect(200);

    const emailService = app.get(EmailService);
    const outbox = emailService.getDevOutbox();
    const last = outbox[outbox.length - 1];
    expect(last?.to).toBe(testEmail);
    const match = last?.text.match(/token=([a-f0-9]+)/);
    expect(match?.[1]).toBeTruthy();

    const newPassword = 'NewValidPass456!';
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: match![1], newPassword })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: testEmail, password: newPassword })
      .expect(200);
  });
});

