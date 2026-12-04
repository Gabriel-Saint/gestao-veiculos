import { daysBetween, isIsoDate, localDate, yearOf } from './local-date.js';

describe('localDate', () => {
  it('23h em Brasília (02h UTC do dia seguinte) ainda é o mesmo dia', () => {
    expect(localDate(new Date('2026-12-05T02:00:00Z'))).toBe('2026-12-04');
  });

  it('a partir de 03h UTC já é o dia seguinte em Brasília', () => {
    expect(localDate(new Date('2026-12-05T03:00:00Z'))).toBe('2026-12-05');
  });
});

describe('daysBetween', () => {
  it('conta dias civis, positivo no futuro e negativo no passado', () => {
    expect(daysBetween('2026-12-04', '2026-12-14')).toBe(10);
    expect(daysBetween('2026-12-04', '2026-12-03')).toBe(-1);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-12-04', '2026-12-04')).toBe(0);
  });
});

describe('isIsoDate', () => {
  it('aceita datas reais e recusa formatos ou dias inexistentes', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('04/12/2026')).toBe(false);
  });
});

describe('yearOf', () => {
  it('extrai o ano', () => {
    expect(yearOf('2026-12-04')).toBe(2026);
  });
});
