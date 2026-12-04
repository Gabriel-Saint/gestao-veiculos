import {
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { ListVehicles } from './list-vehicles.js';

describe('ListVehicles', () => {
  let kit: FleetTestKit;

  beforeEach(async () => {
    kit = fleetTestKit();
    const create = new CreateVehicle(kit);
    await create.execute(donoA, { ...strada, plate: 'XYZ9A87', model: 'Hilux' });
    await create.execute(donoA, {
      ...strada,
      plate: 'ABC1234',
      model: 'Gol',
      ipvaDue: '2026-12-03',
      insuranceDue: '2026-12-14',
    });
    await create.execute(donoB, { ...strada, plate: 'BBB2B22' });
  });

  it('só os veículos da frota do ator, ordenados por placa', async () => {
    const lista = await new ListVehicles(kit).execute(donoA);

    expect(lista.map((v) => v.plateDisplay)).toEqual(['ABC-1234', 'XYZ9A87']);
  });

  it('traz os estados dos documentos e o de maior atenção (vencido antes de vencendo)', async () => {
    const [gol, hilux] = await new ListVehicles(kit).execute(donoA);

    expect(gol.documents.map((d) => d.status)).toEqual(['NOT_SET', 'OVERDUE', 'DUE_SOON']);
    expect(gol.attention).toMatchObject({ type: 'IPVA', status: 'OVERDUE', days: -1 });
    expect(hilux.attention).toBeNull();
  });
});
