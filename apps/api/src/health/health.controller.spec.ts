import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns service status ok', () => {
    const controller = new HealthController();
    const res = controller.check();
    expect(res.status).toBe('ok');
    expect(res.service).toBe('marinex-api');
    expect(typeof res.timestamp).toBe('string');
  });
});

