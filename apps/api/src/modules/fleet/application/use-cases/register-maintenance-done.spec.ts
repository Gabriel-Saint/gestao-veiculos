import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateMaintenancePlan } from './create-maintenance-plan.js';
import { CreateVehicle } from './create-vehicle.js';
import { RegisterMaintenanceDone } from './register-maintenance-done.js';

const code = (c: string) => expect.objectContaining({ code: c });

describe('RegisterMaintenanceDone', () => {
  let kit: FleetTestKit;
  let done: RegisterMaintenanceDone;
  let planId: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    done = new RegisterMaintenanceDone(kit);
    const vehicleId = (
      await new CreateVehicle(kit).execute(donoA, { ...strada, currentKm: 50_100 })
    ).id;
    planId = (
      await new CreateMaintenancePlan(kit).execute(donoA, vehicleId, {
        type: 'OIL_CHANGE',
        intervalKm: 10_000,
        lastDoneKm: 40_000,
        lastDoneAt: '2026-06-01',
      })
    ).id;
  });

  it('plano atrasado registrado aos 50.100 → próxima 60.100, em dia; sem data vale hoje', async () => {
    const view = await done.execute(donoA, planId, { km: 50_100 });
    expect(view).toMatchObject({
      lastDoneKm: 50_100,
      lastDoneAt: '2026-12-04',
      nextKm: 60_100,
      remainingKm: 10_000,
      status: 'OK',
    });
    expect((await kit.plans.findById(donoA.fleetId, planId))?.lastDoneKm).toBe(50_100);
  });

  it('aceita data passada', async () => {
    const view = await done.execute(donoA, planId, { km: 50_000, date: '2026-11-30' });
    expect(view.lastDoneAt).toBe('2026-11-30');
  });

  it.each([39_999, 50_101])(
    'km %i fora de [última, atual] → INVALID_DONE_KM com os limites',
    async (km) => {
      await expect(done.execute(donoA, planId, { km })).rejects.toThrow(
        expect.objectContaining({
          code: 'INVALID_DONE_KM',
          message: 'A quilometragem da execução deve ficar entre 40.000 km e 50.100 km',
        }),
      );
    },
  );

  it('data futura → INVALID_DONE_DATE e nada muda', async () => {
    await expect(done.execute(donoA, planId, { km: 50_000, date: '2026-12-05' })).rejects.toThrow(
      code('INVALID_DONE_DATE'),
    );
    expect((await kit.plans.findById(donoA.fleetId, planId))?.lastDoneKm).toBe(40_000);
  });

  it('plano de outra frota → PLAN_NOT_FOUND', async () => {
    await expect(done.execute(donoB, planId, { km: 50_000 })).rejects.toThrow(
      code('PLAN_NOT_FOUND'),
    );
  });
});
