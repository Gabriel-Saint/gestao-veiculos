import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { ListOdometerReadings } from './list-odometer-readings.js';
import { RecordOdometerReading } from './record-odometer-reading.js';

describe('ListOdometerReadings', () => {
  let kit: FleetTestKit;
  let list: ListOdometerReadings;
  let id: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    list = new ListOdometerReadings(kit);
    id = (await new CreateVehicle(kit).execute(donoA, strada)).id;
    const record = new RecordOdometerReading(kit);
    for (const km of [45_100, 45_200, 45_300]) await record.execute(donoA, id, { km });
  });

  it('ordem decrescente de km com autor', async () => {
    const page = await list.execute(donoA, id, { limit: 50 });

    expect(page.items.map((r) => r.km)).toEqual([45_300, 45_200, 45_100, 45_000]);
    expect(page.items[0].author).toEqual({ id: donoA.userId, name: 'Ana' });
    expect(page.nextBeforeKm).toBeNull();
  });

  it('pagina pelo cursor beforeKm', async () => {
    const primeira = await list.execute(donoA, id, { limit: 2 });
    expect(primeira.items.map((r) => r.km)).toEqual([45_300, 45_200]);
    expect(primeira.nextBeforeKm).toBe(45_200);

    const segunda = await list.execute(donoA, id, { limit: 2, beforeKm: primeira.nextBeforeKm! });
    expect(segunda.items.map((r) => r.km)).toEqual([45_100, 45_000]);
    expect(segunda.nextBeforeKm).toBeNull();
  });

  it('veículo de outra frota → VEHICLE_NOT_FOUND', async () => {
    await expect(list.execute(donoB, id, { limit: 50 })).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
    });
  });
});
