import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { UpdateVehicle } from './update-vehicle.js';

describe('UpdateVehicle', () => {
  let kit: FleetTestKit;
  let update: UpdateVehicle;
  let id: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    update = new UpdateVehicle(kit);
    const create = new CreateVehicle(kit);
    id = (await create.execute(donoA, { ...strada, insuranceDue: '2027-03-01' })).id;
    await create.execute(donoA, { ...strada, plate: 'ABC1234' });
  });

  it('altera placa, modelo, ano e datas; null limpa a data; km continua o mesmo', async () => {
    const v = await update.execute(donoA, id, {
      plate: 'xyz-9876',
      model: 'Strada Cabine Dupla',
      year: 2023,
      licensingDue: '2027-05-10',
      insuranceDue: null,
    });

    expect(v).toMatchObject({
      plateDisplay: 'XYZ-9876',
      model: 'Strada Cabine Dupla',
      year: 2023,
      currentKm: 45_000,
    });
    expect(v.documents.map((d) => d.dueDate)).toEqual(['2027-05-10', null, null]);
  });

  it('manter a própria placa é aceito', async () => {
    await expect(
      update.execute(donoA, id, { plate: 'abc1d23', model: 'X' }),
    ).resolves.toMatchObject({
      model: 'X',
    });
  });

  it('placa de outro veículo da frota → PLATE_TAKEN', async () => {
    await expect(update.execute(donoA, id, { plate: 'ABC-1234' })).rejects.toMatchObject({
      code: 'PLATE_TAKEN',
    });
  });

  it('veículo de outra frota → VEHICLE_NOT_FOUND', async () => {
    await expect(update.execute(donoB, id, { model: 'Invasão' })).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
    });
    expect((await kit.vehicles.findById('fleet-a', id))!.model).toBe('Fiat Strada');
  });
});
