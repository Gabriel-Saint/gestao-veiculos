import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';

describe('CreateVehicle', () => {
  let kit: FleetTestKit;
  let create: CreateVehicle;

  beforeEach(() => {
    kit = fleetTestKit();
    create = new CreateVehicle(kit);
  });

  it('cadastra na frota do ator com a leitura inicial (autor e data do cadastro)', async () => {
    const v = await create.execute(donoA, strada);

    expect(v).toMatchObject({ plate: 'ABC1D23', model: 'Fiat Strada', currentKm: 45_000 });
    expect(v.readings.items).toEqual([
      {
        km: 45_000,
        readAt: '2026-12-04T15:00:00.000Z',
        author: { id: donoA.userId, name: 'Ana' },
      },
    ]);
    expect((await kit.vehicles.list('fleet-a')).map((x) => x.id)).toEqual([v.id]);
  });

  it('normaliza a placa antiga digitada com hífen e minúsculas', async () => {
    const v = await create.execute(donoA, { ...strada, plate: 'abc-1234' });

    expect(v.plate).toBe('ABC1234');
    expect(v.plateDisplay).toBe('ABC-1234');
  });

  it('placa fora dos formatos → INVALID_PLATE', async () => {
    await expect(create.execute(donoA, { ...strada, plate: 'AB12345' })).rejects.toMatchObject({
      code: 'INVALID_PLATE',
    });
  });

  it('placa repetida na frota (com ou sem hífen) → PLATE_TAKEN', async () => {
    await create.execute(donoA, { ...strada, plate: 'ABC1234' });

    await expect(create.execute(donoA, { ...strada, plate: 'abc-1234' })).rejects.toMatchObject({
      code: 'PLATE_TAKEN',
    });
  });

  it('a mesma placa em outra frota é aceita', async () => {
    await create.execute(donoA, strada);

    await expect(create.execute(donoB, strada)).resolves.toMatchObject({ plate: 'ABC1D23' });
  });

  it.each([1949, 2028])('ano %s → INVALID_YEAR', async (year) => {
    await expect(create.execute(donoA, { ...strada, year })).rejects.toMatchObject({
      code: 'INVALID_YEAR',
    });
  });

  it('guarda os vencimentos informados', async () => {
    const v = await create.execute(donoA, { ...strada, insuranceDue: '2026-12-14' });

    expect(v.documents[2]).toEqual({
      type: 'INSURANCE',
      dueDate: '2026-12-14',
      status: 'DUE_SOON',
      days: 10,
    });
  });
});
