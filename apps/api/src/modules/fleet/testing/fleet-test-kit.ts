import type { Actor } from '../../../shared/application/actor.js';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { SequentialIds } from '../../../shared/testing/sequential-ids.js';
import { FakeDriverInvitations } from './fake-driver-invitations.js';
import { InMemoryDriverRepository } from './in-memory-driver.repository.js';
import { InMemoryMaintenancePlanRepository } from './in-memory-maintenance-plan.repository.js';
import { InMemoryVehicleRepository } from './in-memory-vehicle.repository.js';

export const donoA: Actor = {
  userId: 'user-a',
  role: 'OWNER',
  fleetId: 'fleet-a',
  sessionId: 's-a',
};
export const donoB: Actor = {
  userId: 'user-b',
  role: 'OWNER',
  fleetId: 'fleet-b',
  sessionId: 's-b',
};

/** Motorista da frota A; só existe para os casos de uso depois de `kit.drivers.create(...)`. */
export const motoristaA: Actor = {
  userId: 'user-carlos',
  role: 'DRIVER',
  fleetId: 'fleet-a',
  sessionId: 's-c',
};

/** Dependências dos casos de uso da frota, todas em memória. Hoje = 04/12/2026 em Brasília. */
export function fleetTestKit(now = '2026-12-04T15:00:00Z') {
  const vehicles = new InMemoryVehicleRepository();
  vehicles.userNames.set(donoA.userId, 'Ana');
  vehicles.userNames.set(donoB.userId, 'Bruno');
  const drivers = new InMemoryDriverRepository(
    new Set(['ana@exemplo.com', 'bruno@exemplo.com']),
    vehicles.userNames,
  );
  vehicles.assignedUsers = (vehicleId) => drivers.assignedUsers(vehicleId);
  return {
    clock: new FixedClock(new Date(now)),
    ids: new SequentialIds(),
    vehicles,
    drivers,
    invitations: new FakeDriverInvitations(),
    plans: new InMemoryMaintenancePlanRepository(vehicles),
  };
}

export type FleetTestKit = ReturnType<typeof fleetTestKit>;

/** Corpo válido de cadastro, para variar só o que importa em cada teste. */
export const strada = {
  plate: 'ABC1D23',
  model: 'Fiat Strada',
  year: 2022,
  currentKm: 45_000,
};

/** Corpo válido de convite. */
export const carlos = {
  name: 'Carlos',
  email: 'carlos@exemplo.com',
  cnhNumber: '123.456.789-01',
  cnhDue: '2028-05-10',
};
