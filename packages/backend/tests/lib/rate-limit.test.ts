import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../../src/lib/rate-limit';

describe('RateLimiter', () => {
  let limiter: RateLimiter;
  beforeEach(() => { limiter = new RateLimiter(10, 60_000); });

  it('allows requests under limit', () => {
    for (let i = 0; i < 10; i++) {
      expect(limiter.check('1.2.3.4')).toBe(true);
    }
  });

  it('blocks requests over limit', () => {
    for (let i = 0; i < 10; i++) limiter.check('1.2.3.4');
    expect(limiter.check('1.2.3.4')).toBe(false);
  });

  it('tracks IPs independently', () => {
    for (let i = 0; i < 10; i++) limiter.check('1.2.3.4');
    expect(limiter.check('5.6.7.8')).toBe(true);
  });
});
