import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { RecordOdometerReading } from './record-odometer-reading.js';

describe('RecordOdometerReading', () => {
  let kit: FleetTestKit;
  let record: RecordOdometerReading;
  let id: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    record = new RecordOdometerReading(kit);
    id = (await new CreateVehicle(kit).execute(donoA, strada)).id;
    kit.clock.advance(3_600_000);
  });

  const atual = async () => (await kit.vehicles.findById('fleet-a', id))!.currentKm;

  it('km maior grava a leitura com autor e data e atualiza o atual', async () => {
    const leitura = await record.execute(donoA, id, { km: 45_350 });

    expect(leitura).toEqual({
      km: 45_350,
      readAt: '2026-12-04T16:00:00.000Z',
      author: { id: donoA.userId, name: 'Ana' },
    });
    expect(await atual()).toBe(45_350);
  });

  it.each([45_000, 44_000])('km %s (igual ou menor) é recusado e nada muda', async (km) => {
    await record.execute(donoA, id, { km: 45_350 });

    await expect(
      record.execute(donoA, id, { km: km === 45_000 ? 45_350 : km }),
    ).rejects.toMatchObject({
      code: 'KM_NOT_INCREASING',
      message: 'A quilometragem deve ser maior que a atual (45.350 km)',
    });
    expect(await atual()).toBe(45_350);
    expect(kit.vehicles.readings).toHaveLength(2);
  });

  it.each([45_000.5, 10_000_000])('km %s → INVALID_KM', async (km) => {
    await expect(record.execute(donoA, id, { km })).rejects.toMatchObject({ code: 'INVALID_KM' });
  });

  it('veículo de outra frota → VEHICLE_NOT_FOUND', async () => {
    await expect(record.execute(donoB, id, { km: 50_000 })).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
    });
    expect(await atual()).toBe(45_000);
  });
});
