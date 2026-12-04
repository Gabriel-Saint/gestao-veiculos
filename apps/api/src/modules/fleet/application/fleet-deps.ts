import type { Clock } from '../../../shared/application/ports/clock.js';
import type { IdGenerator } from '../../../shared/application/ports/id-generator.js';
import type { VehicleRepository } from './ports/vehicle-repository.js';

/** Portas que os casos de uso da frota podem pedir. */
export interface FleetDeps {
  vehicles: VehicleRepository;
  clock: Clock;
  ids: IdGenerator;
}

export const FLEET_DEPS = Symbol('FleetDeps');
