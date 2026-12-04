import { Session } from './session.js';

const T0 = new Date('2026-12-04T12:00:00Z');
const at = (ms: number) => new Date(T0.getTime() + ms);
const DAY = 86_400_000;

describe('Session', () => {
  const start = () => Session.start({ id: 's1', userId: 'u1', tokenHash: 'h', now: T0, days: 7 });

  it('fica ativa por 7 dias', () => {
    const s = start();
    expect(s.isActive(at(7 * DAY - 1000))).toBe(true);
    expect(s.isActive(at(7 * DAY + 1000))).toBe(false);
  });

  it('revoke() encerra a sessão e não permite replay', () => {
    const s = start();
    s.revoke(at(1000));
    expect(s.isActive(at(2000))).toBe(false);
    expect(s.canBeReplayed(at(2000))).toBe(false);
  });

  it('rotate() grava a substituta e permite replay só por 10 s', () => {
    const s = start();
    s.rotate('s2', at(1000));
    expect(s.replacedById).toBe('s2');
    expect(s.isActive(at(1001))).toBe(false);
    expect(s.canBeReplayed(at(1000 + 9_999))).toBe(true);
    expect(s.canBeReplayed(at(1000 + 10_001))).toBe(false);
  });

  it('revoke() depois de expirada não muda nada', () => {
    const s = start();
    s.revoke(at(1000));
    s.revoke(at(5000));
    expect(s.revokedAt).toEqual(at(1000));
  });
});
