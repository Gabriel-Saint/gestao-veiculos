import type { Actor } from '../../../../shared/application/actor.js';
import {
  carlos,
  donoA,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { GetVehicle } from './get-vehicle.js';
import { InviteDriver } from './invite-driver.js';
import { ListOdometerReadings } from './list-odometer-readings.js';
import { ListVehicles } from './list-vehicles.js';
import { RecordOdometerReading } from './record-odometer-reading.js';
import { RemoveDriver } from './remove-driver.js';

describe('motorista nos veículos', () => {
  let kit: FleetTestKit;
  let motorista: Actor;
  let driverId: string;
  let stradaId: string;
  let golId: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    const create = new CreateVehicle(kit);
    stradaId = (await create.execute(donoA, strada)).id;
    golId = (await create.execute(donoA, { ...strada, plate: 'XYZ9876', model: 'VW Gol' })).id;
    driverId = (await new InviteDriver(kit).execute(donoA, { ...carlos, vehicleIds: [stradaId] }))
      .id;
    const d = await kit.drivers.findById(donoA.fleetId, driverId);
    kit.drivers.activate(d!.userId);
    motorista = { userId: d!.userId, role: 'DRIVER', fleetId: donoA.fleetId, sessionId: 's-c' };
  });

  it('lista só os veículos atribuídos; o dono continua vendo todos', async () => {
    const list = new ListVehicles(kit);
    expect((await list.execute(motorista)).map((v) => v.id)).toEqual([stradaId]);
    expect(await list.execute(donoA)).toHaveLength(2);
  });

  it('detalhe do atribuído sem motoristas; dono vê os motoristas', async () => {
    const get = new GetVehicle(kit);
    const doMotorista = await get.execute(motorista, stradaId);
    expect(doMotorista.drivers).toBeUndefined();
    expect((await get.execute(donoA, stradaId)).drivers).toEqual([
      { id: driverId, name: 'Carlos' },
    ]);
    expect((await get.execute(donoA, golId)).drivers).toEqual([]);
  });

  it('veículo não atribuído responde como inexistente', async () => {
    await expect(new GetVehicle(kit).execute(motorista, golId)).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
    });
    await expect(
      new RecordOdometerReading(kit).execute(motorista, golId, { km: 50_000 }),
    ).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
    await expect(
      new ListOdometerReadings(kit).execute(motorista, golId, { limit: 50 }),
    ).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
  });

  it('registra leitura com o motorista como autor', async () => {
    const reading = await new RecordOdometerReading(kit).execute(motorista, stradaId, {
      km: 46_000,
    });
    expect(reading.author).toEqual({ id: motorista.userId, name: 'Carlos' });
    const page = await new ListOdometerReadings(kit).execute(donoA, stradaId, { limit: 50 });
    expect(page.items[0]).toMatchObject({ km: 46_000, author: { name: 'Carlos' } });
  });

  it('motorista removido com token ainda válido → SESSION_ENDED', async () => {
    await new RemoveDriver(kit).execute(donoA, driverId);
    await expect(new ListVehicles(kit).execute(motorista)).rejects.toMatchObject({
      code: 'SESSION_ENDED',
    });
    await expect(new GetVehicle(kit).execute(motorista, stradaId)).rejects.toMatchObject({
      code: 'SESSION_ENDED',
    });
  });
});
