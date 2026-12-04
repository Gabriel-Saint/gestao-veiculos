import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { Vehicle } from '../domain/vehicle.js';
import { toOdometerPage, toVehicleDetail, toVehicleSummary } from './vehicle-view.js';

describe('vehicle-view', () => {
  const clock = new FixedClock(new Date('2026-12-04T15:00:00Z'));
  const { vehicle } = Vehicle.register({
    id: 'v1',
    readingId: 'r1',
    fleetId: 'f1',
    plate: 'abc1234',
    model: 'Gol',
    year: 2015,
    km: 120_000,
    documents: { licensingDue: '2026-12-20', ipvaDue: '2026-12-03', insuranceDue: null },
    authorId: 'u1',
    now: clock.now(),
  });

  it('resumo traz placa normalizada e formatada, os 3 documentos em ordem e a atenção', () => {
    const s = toVehicleSummary(vehicle, clock.now());

    expect(s).toMatchObject({
      id: 'v1',
      plate: 'ABC1234',
      plateDisplay: 'ABC-1234',
      model: 'Gol',
      year: 2015,
      currentKm: 120_000,
    });
    expect(s.documents.map((d) => d.type)).toEqual(['LICENSING', 'IPVA', 'INSURANCE']);
    expect(s.attention).toMatchObject({ type: 'IPVA', status: 'OVERDUE', days: -1 });
  });

  it('"hoje" é o dia de Brasília: 01h UTC ainda é o dia anterior', () => {
    const madrugadaUtc = new Date('2026-12-05T01:00:00Z'); // 22h de 04/12 em Brasília
    const s = toVehicleSummary(vehicle, madrugadaUtc);

    expect(s.documents[0]).toMatchObject({ type: 'LICENSING', days: 16 });
  });

  it('página de leituras indica o cursor só quando há mais', () => {
    const views = [3, 2, 1].map((km) => ({ km, readAt: clock.now(), author: null }));

    expect(toOdometerPage(views, 2)).toEqual({
      items: [
        { km: 3, readAt: clock.now().toISOString(), author: null },
        { km: 2, readAt: clock.now().toISOString(), author: null },
      ],
      nextBeforeKm: 2,
    });
    expect(toOdometerPage(views.slice(0, 2), 2).nextBeforeKm).toBeNull();
  });

  it('detalhe junta o resumo, datas e a primeira página', () => {
    const d = toVehicleDetail(vehicle, clock.now(), { items: [], nextBeforeKm: null });

    expect(d.createdAt).toBe('2026-12-04T15:00:00.000Z');
    expect(d.readings).toEqual({ items: [], nextBeforeKm: null });
  });
});
