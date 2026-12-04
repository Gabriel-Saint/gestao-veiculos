import type { Actor } from '../../../shared/application/actor.js';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { SequentialIds } from '../../../shared/testing/sequential-ids.js';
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

/** Dependências dos casos de uso da frota, todas em memória. Hoje = 04/12/2026 em Brasília. */
export function fleetTestKit(now = '2026-12-04T15:00:00Z') {
  const vehicles = new InMemoryVehicleRepository();
  vehicles.userNames.set(donoA.userId, 'Ana');
  vehicles.userNames.set(donoB.userId, 'Bruno');
  return {
    clock: new FixedClock(new Date(now)),
    ids: new SequentialIds(),
    vehicles,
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
