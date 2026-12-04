import { Driver } from '../../fleet/domain/driver.js';
import { MaintenancePlan } from '../../fleet/domain/maintenance-plan.js';
import { Vehicle } from '../../fleet/domain/vehicle.js';
import { openAlerts } from './open-alerts.js';

const now = new Date('2026-12-04T15:00:00Z');

function vehicle(documents: Parameters<typeof Vehicle.register>[0]['documents'], km = 49_600) {
  return Vehicle.register({
    id: 'v1',
    readingId: 'r1',
    fleetId: 'f1',
    plate: 'ABC1D23',
    model: 'Fiat Strada',
    year: 2022,
    km,
    documents,
    authorId: 'u1',
    now,
  }).vehicle;
}

const carlos = (cnhDue: string) =>
  Driver.invite({
    id: 'd1',
    userId: 'u2',
    fleetId: 'f1',
    name: 'Carlos',
    email: 'carlos@exemplo.com',
    cnhNumber: '12345678901',
    cnhDue,
  });

const plan = (over: Partial<Parameters<typeof MaintenancePlan.restore>[0]> = {}) =>
  MaintenancePlan.restore({
    id: 'p1',
    vehicleId: 'v1',
    type: 'OIL_CHANGE',
    intervalKm: 10_000,
    lastDoneKm: 40_000,
    lastDoneAt: '2026-06-01',
    ...over,
  });

describe('openAlerts', () => {
  it('documento, CNH e manutenção com marco, textos e link', () => {
    const alerts = openAlerts(
      {
        vehicles: [vehicle({ insuranceDue: '2026-12-14', ipvaDue: '2026-12-03' })],
        drivers: [carlos('2026-12-24')],
        plans: [plan()],
      },
      now,
    );
    expect(alerts).toEqual([
      {
        kind: 'DOCUMENT',
        targetId: 'v1:IPVA',
        milestone: 'OVERDUE@2026-12-03',
        severity: 'OVERDUE',
        title: 'IPVA · ABC1D23',
        detail: 'venceu há 1 dia (03/12/2026)',
        link: '/veiculos/v1',
        urgency: -1,
      },
      expect.objectContaining({
        kind: 'DOCUMENT',
        targetId: 'v1:INSURANCE',
        milestone: 'D15@2026-12-14',
        title: 'Seguro · ABC1D23',
        detail: 'vence em 10 dias (14/12/2026)',
      }),
      expect.objectContaining({
        kind: 'CNH',
        targetId: 'd1',
        milestone: 'D30@2026-12-24',
        title: 'CNH · Carlos',
        link: '/motoristas/d1/editar',
      }),
      expect.objectContaining({
        kind: 'MAINTENANCE',
        targetId: 'p1',
        milestone: 'SOON@50000',
        severity: 'DUE_SOON',
        title: 'Troca de óleo · ABC1D23',
        detail: 'faltam 400 km (próxima aos 50.000 km)',
        urgency: 400,
      }),
    ]);
  });

  it('manutenção atrasada vira LATE e vem antes das próximas', () => {
    const alerts = openAlerts(
      { vehicles: [vehicle({ insuranceDue: '2026-12-10' }, 50_100)], drivers: [], plans: [plan()] },
      now,
    );
    expect(alerts.map((a) => a.milestone)).toEqual(['LATE@50000', 'D7@2026-12-10']);
    expect(alerts[0].detail).toBe('atrasada há 100 km (próxima aos 50.000 km)');
  });

  it('plano em dia, documento sem data, vencimento além de 30 dias e plano sem veículo não geram alerta', () => {
    const alerts = openAlerts(
      {
        vehicles: [vehicle({ licensingDue: '2027-01-04' }, 45_000)],
        drivers: [carlos('2028-05-10')],
        plans: [plan(), plan({ id: 'p2', vehicleId: 'outro' })],
      },
      now,
    );
    expect(alerts).toEqual([]);
  });
});
