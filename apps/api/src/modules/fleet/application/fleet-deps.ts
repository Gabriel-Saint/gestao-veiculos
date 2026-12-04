import type { Clock } from '../../../shared/application/ports/clock.js';
import type { IdGenerator } from '../../../shared/application/ports/id-generator.js';
import type { DriverInvitations } from './ports/driver-invitations.js';
import type { DriverRepository } from './ports/driver-repository.js';
import type { MaintenancePlanRepository } from './ports/maintenance-plan-repository.js';
import type { VehicleRepository } from './ports/vehicle-repository.js';

/** Portas que os casos de uso da frota podem pedir. */
export interface FleetDeps {
  vehicles: VehicleRepository;
  drivers: DriverRepository;
  invitations: DriverInvitations;
  plans: MaintenancePlanRepository;
  clock: Clock;
  ids: IdGenerator;
}

export const FLEET_DEPS = Symbol('FleetDeps');
