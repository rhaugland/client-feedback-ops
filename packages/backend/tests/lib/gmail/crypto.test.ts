import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.stubEnv('GMAIL_TOKEN_SECRET', 'test-secret-key-that-is-32-bytes!');

import { encryptToken, decryptToken } from '../../../src/lib/gmail/crypto';

describe('gmail token encryption', () => {
  it('round-trips a token through encrypt/decrypt', () => {
    const original = 'ya29.a0AfH6SMBxTHIS_IS_A_FAKE_ACCESS_TOKEN_1234567890';
    const encrypted = encryptToken(original);
    expect(encrypted).not.toBe(original);
    expect(encrypted).toContain(':');
    const decrypted = decryptToken(encrypted);
    expect(decrypted).toBe(original);
  });

  it('produces different ciphertext for the same input (random IV)', () => {
    const original = 'some-token-value';
    const a = encryptToken(original);
    const b = encryptToken(original);
    expect(a).not.toBe(b);
    expect(decryptToken(a)).toBe(original);
    expect(decryptToken(b)).toBe(original);
  });

  it('throws on tampered ciphertext', () => {
    const encrypted = encryptToken('my-token');
    const parts = encrypted.split(':');
    parts[1] = parts[1].slice(0, -4) + 'XXXX';
    expect(() => decryptToken(parts.join(':'))).toThrow();
  });
});
