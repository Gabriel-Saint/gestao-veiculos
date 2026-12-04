import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateMaintenancePlan } from './create-maintenance-plan.js';
import { CreateVehicle } from './create-vehicle.js';
import { DeleteMaintenancePlan } from './delete-maintenance-plan.js';
import { DeleteVehicle } from './delete-vehicle.js';
import { ListMaintenancePlans } from './list-maintenance-plans.js';
import { UpdateMaintenancePlan } from './update-maintenance-plan.js';

const oleo = { type: 'OIL_CHANGE' as const, intervalKm: 10_000, lastDoneKm: 40_000 };
const code = (c: string) => expect.objectContaining({ code: c });

describe('planos de manutenção', () => {
  let kit: FleetTestKit;
  let create: CreateMaintenancePlan;
  let list: ListMaintenancePlans;
  let stradaId: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    create = new CreateMaintenancePlan(kit);
    list = new ListMaintenancePlans(kit);
    stradaId = (await new CreateVehicle(kit).execute(donoA, { ...strada, currentKm: 49_600 })).id;
  });

  it('cria com próxima e situação; sem data vale hoje em Brasília', async () => {
    const view = await create.execute(donoA, stradaId, oleo);
    expect(view).toMatchObject({
      vehicleId: stradaId,
      type: 'OIL_CHANGE',
      lastDoneAt: '2026-12-04',
      nextKm: 50_000,
      remainingKm: 400,
      status: 'DUE_SOON',
    });
  });

  it('tipo repetido no veículo → PLAN_TYPE_TAKEN; mesmo tipo em outro veículo é aceito', async () => {
    await create.execute(donoA, stradaId, oleo);
    await expect(create.execute(donoA, stradaId, oleo)).rejects.toThrow(
      expect.objectContaining({
        code: 'PLAN_TYPE_TAKEN',
        message: 'Este veículo já tem um plano de troca de óleo',
      }),
    );
    const golId = (await new CreateVehicle(kit).execute(donoA, { ...strada, plate: 'XYZ9876' })).id;
    await expect(create.execute(donoA, golId, { ...oleo, lastDoneKm: 0 })).resolves.toBeDefined();
  });

  it.each([
    [{ lastDoneKm: 49_601 }, 'INVALID_DONE_KM'],
    [{ lastDoneAt: '2026-12-05' }, 'INVALID_DONE_DATE'],
    [{ intervalKm: 499 }, 'INVALID_INTERVAL'],
  ])('recusa %o', async (over, c) => {
    await expect(create.execute(donoA, stradaId, { ...oleo, ...over })).rejects.toThrow(code(c));
    expect(kit.plans.plans.size).toBe(0);
  });

  it('lista pelo que falta, do mais urgente para o menos', async () => {
    await create.execute(donoA, stradaId, {
      type: 'TIRES',
      intervalKm: 40_000,
      lastDoneKm: 20_000,
    });
    await create.execute(donoA, stradaId, oleo);
    await create.execute(donoA, stradaId, {
      type: 'REVIEW',
      intervalKm: 5_000,
      lastDoneKm: 44_000,
    });
    const views = await list.execute(donoA, stradaId);
    expect(views.map((v) => [v.type, v.remainingKm])).toEqual([
      ['REVIEW', -600],
      ['OIL_CHANGE', 400],
      ['TIRES', 10_400],
    ]);
  });

  it('altera o intervalo e exclui', async () => {
    const { id } = await create.execute(donoA, stradaId, oleo);
    const view = await new UpdateMaintenancePlan(kit).execute(donoA, id, { intervalKm: 5_000 });
    expect(view).toMatchObject({ nextKm: 45_000, remainingKm: -4_600, status: 'OVERDUE' });

    await new DeleteMaintenancePlan(kit).execute(donoA, id);
    expect(await list.execute(donoA, stradaId)).toEqual([]);
  });

  it('veículo ou plano de outra frota → 404', async () => {
    const { id } = await create.execute(donoA, stradaId, oleo);
    await expect(list.execute(donoB, stradaId)).rejects.toThrow(code('VEHICLE_NOT_FOUND'));
    await expect(create.execute(donoB, stradaId, oleo)).rejects.toThrow(code('VEHICLE_NOT_FOUND'));
    await expect(
      new UpdateMaintenancePlan(kit).execute(donoB, id, { intervalKm: 5_000 }),
    ).rejects.toThrow(code('PLAN_NOT_FOUND'));
    await expect(new DeleteMaintenancePlan(kit).execute(donoB, id)).rejects.toThrow(
      code('PLAN_NOT_FOUND'),
    );
    expect(kit.plans.plans.size).toBe(1);
  });

  it('excluir o veículo apaga os planos', async () => {
    await create.execute(donoA, stradaId, oleo);
    await new DeleteVehicle(kit).execute(donoA, stradaId);
    expect(await kit.plans.listByFleet(donoA.fleetId)).toEqual([]);
  });
});
