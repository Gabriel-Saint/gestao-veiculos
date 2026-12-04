import { documentMilestone, dueDetail, maintenanceDetail } from './alert.js';

describe('marcos e textos de alerta', () => {
  it.each([
    [31, null],
    [30, 'D30'],
    [16, 'D30'],
    [15, 'D15'],
    [8, 'D15'],
    [7, 'D7'],
    [0, 'D7'],
    [-1, 'OVERDUE'],
  ])('%i dias → %s', (days, milestone) => {
    expect(documentMilestone(days)).toBe(milestone);
  });

  it.each([
    [-1, 'venceu há 1 dia (03/12/2026)'],
    [-3, 'venceu há 3 dias (03/12/2026)'],
    [0, 'vence hoje (03/12/2026)'],
    [1, 'vence em 1 dia (03/12/2026)'],
    [10, 'vence em 10 dias (03/12/2026)'],
  ])('vencimento %i → %s', (days, text) => {
    expect(dueDetail(days, '2026-12-03')).toBe(text);
  });

  it('textos de manutenção', () => {
    expect(maintenanceDetail(400, 50_000)).toBe('faltam 400 km (próxima aos 50.000 km)');
    expect(maintenanceDetail(-100, 50_000)).toBe('atrasada há 100 km (próxima aos 50.000 km)');
  });
});
