import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { GetVehicle } from './get-vehicle.js';
import { RecordOdometerReading } from './record-odometer-reading.js';

describe('GetVehicle', () => {
  let kit: FleetTestKit;
  let id: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    id = (
      await new CreateVehicle(kit).execute(donoA, {
        ...strada,
        ipvaDue: '2026-12-03',
        insuranceDue: '2026-12-14',
      })
    ).id;
  });

  it('detalhe traz dados, vencimentos com estado e a 1ª página do histórico (50)', async () => {
    const record = new RecordOdometerReading(kit);
    for (let i = 1; i <= 55; i++) await record.execute(donoA, id, { km: 45_000 + i * 100 });

    const v = await new GetVehicle(kit).execute(donoA, id);

    expect(v.currentKm).toBe(50_500);
    expect(v.readings.items).toHaveLength(50);
    expect(v.readings.items[0].km).toBe(50_500);
    expect(v.readings.nextBeforeKm).toBe(45_600);
    expect(v.attention).toMatchObject({ type: 'IPVA', status: 'OVERDUE' });
    expect(v.documents[2]).toMatchObject({ type: 'INSURANCE', status: 'DUE_SOON', days: 10 });
  });

  it('veículo de outra frota → VEHICLE_NOT_FOUND', async () => {
    await expect(new GetVehicle(kit).execute(donoB, id)).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
    });
  });
});
