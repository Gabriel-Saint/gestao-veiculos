import { Driver } from '../domain/driver.js';
import { Plate } from '../domain/plate.js';
import { Vehicle } from '../domain/vehicle.js';
import { toDriverView } from './driver-view.js';

const veiculo = (id: string, plate: string) =>
  Vehicle.restore({
    id,
    fleetId: 'fleet-a',
    plate: Plate.create(plate),
    model: 'Gol',
    year: 2020,
    currentKm: 0,
    licensingDue: null,
    ipvaDue: null,
    insuranceDue: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

const carlos = (cnhDue: string) =>
  Driver.invite({
    id: 'd1',
    userId: 'u1',
    fleetId: 'fleet-a',
    name: 'Carlos',
    email: 'carlos@exemplo.com',
    cnhNumber: '12345678901',
    cnhDue,
    vehicleIds: ['v2', 'v1'],
  });

describe('toDriverView', () => {
  // 01h UTC de 05/12 ainda é 04/12 em Brasília
  const now = new Date('2026-12-05T01:00:00Z');

  it('só os veículos atribuídos, por placa, com a placa formatada', () => {
    const view = toDriverView(
      carlos('2028-05-10'),
      [veiculo('v2', 'XYZ9876'), veiculo('v3', 'AAA1A11'), veiculo('v1', 'ABC1234')],
      now,
    );
    expect(view.vehicles.map((v) => v.plateDisplay)).toEqual(['ABC-1234', 'XYZ-9876']);
  });

  it.each([
    ['2026-12-03', 'OVERDUE', -1],
    ['2026-12-04', 'DUE_SOON', 0],
    ['2027-01-03', 'DUE_SOON', 30],
    ['2027-01-04', 'OK', 31],
  ])('CNH %s → %s (%i) com hoje em Brasília', (due, status, days) => {
    expect(toDriverView(carlos(due), [], now).cnh).toEqual({
      number: '12345678901',
      dueDate: due,
      status,
      days,
    });
  });
});
