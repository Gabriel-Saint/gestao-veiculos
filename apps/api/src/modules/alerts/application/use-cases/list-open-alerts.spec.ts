import { CreateMaintenancePlan } from '../../../fleet/application/use-cases/create-maintenance-plan.js';
import { CreateVehicle } from '../../../fleet/application/use-cases/create-vehicle.js';
import { InviteDriver } from '../../../fleet/application/use-cases/invite-driver.js';
import { RegisterMaintenanceDone } from '../../../fleet/application/use-cases/register-maintenance-done.js';
import { UpdateVehicle } from '../../../fleet/application/use-cases/update-vehicle.js';
import { carlos, donoA, donoB, strada } from '../../../fleet/testing/fleet-test-kit.js';
import { alertsTestKit, type AlertsTestKit } from '../../testing/alerts-test-kit.js';
import { ListOpenAlerts } from './list-open-alerts.js';
import { RunDailyAlerts } from './run-daily-alerts.js';

describe('ListOpenAlerts', () => {
  let kit: AlertsTestKit;
  let list: ListOpenAlerts;
  let stradaId: string;
  let planId: string;

  /** IPVA vencido ontem, CNH em 20 dias, óleo faltando 400 km. */
  beforeEach(async () => {
    kit = alertsTestKit();
    list = new ListOpenAlerts(kit);
    stradaId = (
      await new CreateVehicle(kit).execute(donoA, {
        ...strada,
        currentKm: 49_600,
        ipvaDue: '2026-12-03',
      })
    ).id;
    await new InviteDriver(kit).execute(donoA, { ...carlos, cnhDue: '2026-12-24' });
    planId = (
      await new CreateMaintenancePlan(kit).execute(donoA, stradaId, {
        type: 'OIL_CHANGE',
        intervalKm: 10_000,
        lastDoneKm: 40_000,
      })
    ).id;
  });

  it('ordena por gravidade e urgência', async () => {
    expect(await list.execute(donoA)).toEqual([
      {
        kind: 'DOCUMENT',
        severity: 'OVERDUE',
        title: 'IPVA · ABC1D23',
        detail: 'venceu há 1 dia (03/12/2026)',
        link: `/veiculos/${stradaId}`,
      },
      expect.objectContaining({ kind: 'CNH', title: 'CNH · Carlos', severity: 'DUE_SOON' }),
      expect.objectContaining({
        kind: 'MAINTENANCE',
        detail: 'faltam 400 km (próxima aos 50.000 km)',
      }),
    ]);
  });

  it('só a frota do ator', async () => {
    expect(await list.execute(donoB)).toEqual([]);
  });

  it('inclui alertas já avisados por e-mail', async () => {
    await new RunDailyAlerts(kit).execute();
    expect(await list.execute(donoA)).toHaveLength(3);
  });

  it('resolve ao renovar o documento e registrar a manutenção', async () => {
    await new UpdateVehicle(kit).execute(donoA, stradaId, { ipvaDue: '2027-12-03' });
    await new RegisterMaintenanceDone(kit).execute(donoA, planId, { km: 49_600 });
    expect((await list.execute(donoA)).map((a) => a.kind)).toEqual(['CNH']);
  });
});
