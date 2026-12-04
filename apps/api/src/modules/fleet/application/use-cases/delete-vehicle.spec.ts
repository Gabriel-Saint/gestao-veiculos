import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { DeleteVehicle } from './delete-vehicle.js';
import { RecordOdometerReading } from './record-odometer-reading.js';

describe('DeleteVehicle', () => {
  let kit: FleetTestKit;
  let del: DeleteVehicle;
  let id: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    del = new DeleteVehicle(kit);
    id = (await new CreateVehicle(kit).execute(donoA, strada)).id;
    await new RecordOdometerReading(kit).execute(donoA, id, { km: 46_000 });
  });

  it('remove o veículo e as leituras; a segunda vez é VEHICLE_NOT_FOUND', async () => {
    await del.execute(donoA, id);

    expect(await kit.vehicles.findById('fleet-a', id)).toBeNull();
    expect(kit.vehicles.readings).toHaveLength(0);
    await expect(del.execute(donoA, id)).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
  });

  it('veículo de outra frota → VEHICLE_NOT_FOUND e nada é removido', async () => {
    await expect(del.execute(donoB, id)).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
    expect(await kit.vehicles.findById('fleet-a', id)).not.toBeNull();
  });
});
