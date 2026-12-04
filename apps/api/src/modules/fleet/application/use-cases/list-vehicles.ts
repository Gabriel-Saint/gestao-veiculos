import type { Actor } from '../../../../shared/application/actor.js';
import type { FleetDeps } from '../fleet-deps.js';
import { assignedScope } from '../vehicle-access.js';
import { toVehicleSummary, type VehicleSummary } from '../vehicle-view.js';

export class ListVehicles {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'drivers' | 'clock'>) {}

  async execute(actor: Actor): Promise<VehicleSummary[]> {
    const now = this.deps.clock.now();
    const vehicles = await this.deps.vehicles.list(
      actor.fleetId,
      await assignedScope(this.deps, actor),
    );
    return vehicles.map((v) => toVehicleSummary(v, now));
  }
}
