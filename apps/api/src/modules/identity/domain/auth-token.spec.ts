import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { AuthToken } from './auth-token.js';

const MIN = 60_000;

describe('AuthToken', () => {
  const clock = new FixedClock(new Date('2026-12-04T12:00:00Z'));
  const issue = (type: 'CONFIRM_EMAIL' | 'RESET_PASSWORD') =>
    AuthToken.issue({ id: 't1', userId: 'u1', type, tokenHash: 'h', now: clock.now() });

  it('confirmação vale 24 h e reset vale 30 min', () => {
    expect(issue('CONFIRM_EMAIL').expiresAt.toISOString()).toBe('2026-12-05T12:00:00.000Z');
    expect(issue('RESET_PASSWORD').expiresAt.toISOString()).toBe('2026-12-04T12:30:00.000Z');
  });

  it('é utilizável antes de expirar e enquanto não foi usado', () => {
    const t = issue('RESET_PASSWORD');
    expect(t.isUsable(new Date(clock.now().getTime() + 29 * MIN))).toBe(true);
    expect(t.isUsable(new Date(clock.now().getTime() + 30 * MIN + 1000))).toBe(false);
  });

  it('use() marca o uso uma única vez', () => {
    const t = issue('RESET_PASSWORD');
    t.use(clock.now());
    expect(t.usedAt).toEqual(clock.now());
    expect(() => t.use(clock.now())).toThrow(expect.objectContaining({ code: 'INVALID_TOKEN' }));
  });

  it('use() recusa token expirado', () => {
    const t = issue('RESET_PASSWORD');
    expect(() => t.use(new Date(clock.now().getTime() + 31 * MIN))).toThrow(
      expect.objectContaining({ code: 'INVALID_TOKEN' }),
    );
  });
});
