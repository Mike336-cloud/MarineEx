import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  it('hashes and verifies passwords without storing plaintext', async () => {
    const service = new PasswordService();
    const hash = await service.hash('Maritime!2026');
    expect(hash).not.toBe('Maritime!2026');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await service.verify('Maritime!2026', hash)).toBe(true);
    expect(await service.verify('WrongPass1', hash)).toBe(false);
  });
});

