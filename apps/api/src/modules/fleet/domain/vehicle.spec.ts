import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { Vehicle } from './vehicle.js';

describe('Vehicle', () => {
  const clock = new FixedClock(new Date('2026-12-04T15:00:00Z'));
  const base = {
    id: 'v1',
    readingId: 'r1',
    fleetId: 'f1',
    plate: 'abc1d23',
    model: '  Fiat Strada ',
    year: 2022,
    km: 45_000,
    authorId: 'u1',
  };
  const registrar = (over: Partial<typeof base> & { documents?: object } = {}) =>
    Vehicle.register({ ...base, ...over, now: clock.now() });

  it('cadastra com a leitura inicial e dados normalizados', () => {
    const { vehicle, reading } = registrar();

    expect(vehicle.plate.value).toBe('ABC1D23');
    expect(vehicle.model).toBe('Fiat Strada');
    expect(vehicle.currentKm).toBe(45_000);
    expect(reading).toEqual({
      id: 'r1',
      vehicleId: 'v1',
      km: 45_000,
      readBy: 'u1',
      readAt: clock.now(),
    });
  });

  it.each([1949, 2028, 2022.5])('recusa o ano %s (limite 1950 a ano atual + 1)', (year) => {
    expect(() => registrar({ year })).toThrow(expect.objectContaining({ code: 'INVALID_YEAR' }));
  });

  it('aceita o ano seguinte ao atual', () => {
    expect(registrar({ year: 2027 }).vehicle.year).toBe(2027);
  });

  it.each([-1, 10_000_000, 1.5])('recusa km %s', (km) => {
    expect(() => registrar({ km })).toThrow(expect.objectContaining({ code: 'INVALID_KM' }));
  });

  it.each(['', ' ', 'x'.repeat(101)])('recusa modelo "%s"', (model) => {
    expect(() => registrar({ model })).toThrow(expect.objectContaining({ code: 'INVALID_MODEL' }));
  });

  it.each(['1999-12-31', '2101-01-01', '2026-02-30', '04/12/2026'])(
    'recusa vencimento %s',
    (licensingDue) => {
      expect(() => registrar({ documents: { licensingDue } })).toThrow(
        expect.objectContaining({ code: 'INVALID_DUE_DATE' }),
      );
    },
  );

  describe('recordReading', () => {
    it('aceita km maior e atualiza o atual', () => {
      const { vehicle } = registrar();
      const reading = vehicle.recordReading(45_350, 'u1', clock.now(), 'r2');

      expect(reading.km).toBe(45_350);
      expect(vehicle.currentKm).toBe(45_350);
    });

    it.each([45_000, 44_999])('recusa %s com o km atual na mensagem', (km) => {
      const { vehicle } = registrar();

      expect(() => vehicle.recordReading(km, 'u1', clock.now(), 'r2')).toThrow(
        expect.objectContaining({
          code: 'KM_NOT_INCREASING',
          message: 'A quilometragem deve ser maior que a atual (45.000 km)',
        }),
      );
      expect(vehicle.currentKm).toBe(45_000);
    });
  });

  describe('update', () => {
    it('altera dados e limpa data com null, sem tocar no km', () => {
      const { vehicle } = registrar({ documents: { ipvaDue: '2027-01-10' } });
      vehicle.update({ plate: 'abc-1234', model: 'Strada', ipvaDue: null }, clock.now());

      expect(vehicle.plate.display).toBe('ABC-1234');
      expect(vehicle.model).toBe('Strada');
      expect(vehicle.ipvaDue).toBeNull();
      expect(vehicle.currentKm).toBe(45_000);
    });

    it('edição inválida não altera nada', () => {
      const { vehicle } = registrar();

      expect(() => vehicle.update({ model: 'Novo', year: 1900 }, clock.now())).toThrow();
      expect(vehicle.model).toBe('Fiat Strada');
    });
  });

  it('documentos saem na ordem licenciamento, IPVA, seguro com o estado de hoje', () => {
    const { vehicle } = registrar({ documents: { insuranceDue: '2026-12-14' } });

    expect(vehicle.documents(clock.now()).map((d) => [d.type, d.status])).toEqual([
      ['LICENSING', 'NOT_SET'],
      ['IPVA', 'NOT_SET'],
      ['INSURANCE', 'DUE_SOON'],
    ]);
  });
});
