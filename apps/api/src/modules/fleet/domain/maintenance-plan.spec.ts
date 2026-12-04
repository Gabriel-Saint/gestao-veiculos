import { MaintenancePlan } from './maintenance-plan.js';

const now = new Date('2026-12-04T15:00:00Z');
const strada = (currentKm: number) => ({ id: 'v1', currentKm });
const oleo = (
  currentKm = 49_600,
  over: Partial<Parameters<typeof MaintenancePlan.create>[0]> = {},
) =>
  MaintenancePlan.create(
    { id: 'p1', type: 'OIL_CHANGE', intervalKm: 10_000, lastDoneKm: 40_000, ...over },
    strada(currentKm),
    now,
  );
const code = (c: string) => expect.objectContaining({ code: c });

describe('MaintenancePlan', () => {
  it.each([
    [45_000, 'OK', 5_000],
    [49_500, 'DUE_SOON', 500],
    [49_600, 'DUE_SOON', 400],
    [50_000, 'DUE_SOON', 0],
    [50_100, 'OVERDUE', -100],
  ])('óleo a cada 10.000, último 40.000, hodômetro %i → %s (%i)', (km, status, remainingKm) => {
    expect(oleo().state(km)).toEqual({ nextKm: 50_000, remainingKm, status });
  });

  it('sem data da última execução vale hoje em Brasília', () => {
    // 01h UTC de 05/12 ainda é 04/12 em São Paulo
    const plan = MaintenancePlan.create(
      { id: 'p', type: 'TIRES', intervalKm: 40_000, lastDoneKm: 0 },
      strada(10),
      new Date('2026-12-05T01:00:00Z'),
    );
    expect(plan.lastDoneAt).toBe('2026-12-04');
    expect(plan.name).toBe('Pneus');
  });

  it.each([
    [{ intervalKm: 499 }, 'INVALID_INTERVAL'],
    [{ intervalKm: 200_001 }, 'INVALID_INTERVAL'],
    [{ intervalKm: 1000.5 }, 'INVALID_INTERVAL'],
    [{ lastDoneKm: 49_601 }, 'INVALID_DONE_KM'],
    [{ lastDoneKm: -1 }, 'INVALID_DONE_KM'],
    [{ lastDoneAt: '2026-12-05' }, 'INVALID_DONE_DATE'],
    [{ lastDoneAt: '2026-02-30' }, 'INVALID_DONE_DATE'],
  ])('recusa %o', (over, c) => {
    expect(() => oleo(49_600, over)).toThrow(code(c));
  });

  it('registrar execução recalcula a próxima', () => {
    const plan = oleo(50_100);
    plan.registerDone(50_100, undefined, strada(50_100), now);
    expect(plan.lastDoneAt).toBe('2026-12-04');
    expect(plan.state(50_100)).toEqual({ nextKm: 60_100, remainingKm: 10_000, status: 'OK' });
  });

  it('execução fora de [última, atual] ou com data futura é recusada sem mudar nada', () => {
    const plan = oleo(50_100);
    expect(() => plan.registerDone(39_999, undefined, strada(50_100), now)).toThrow(
      expect.objectContaining({
        code: 'INVALID_DONE_KM',
        message: expect.stringContaining('40.000 km e 50.100 km'),
      }),
    );
    expect(() => plan.registerDone(50_101, undefined, strada(50_100), now)).toThrow(
      code('INVALID_DONE_KM'),
    );
    expect(() => plan.registerDone(50_000, '2026-12-05', strada(50_100), now)).toThrow(
      code('INVALID_DONE_DATE'),
    );
    expect(plan.lastDoneKm).toBe(40_000);
  });

  it('muda o intervalo', () => {
    const plan = oleo();
    plan.changeInterval(5_000);
    expect(plan.nextKm).toBe(45_000);
    expect(() => plan.changeInterval(100)).toThrow(code('INVALID_INTERVAL'));
  });
});
