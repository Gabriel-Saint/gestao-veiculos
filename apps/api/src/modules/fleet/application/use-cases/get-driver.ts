import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import { type DriverView, toDriverView } from '../driver-view.js';
import type { FleetDeps } from '../fleet-deps.js';

export class GetDriver {
  constructor(private readonly deps: Pick<FleetDeps, 'drivers' | 'vehicles' | 'clock'>) {}

  async execute(actor: Actor, id: string): Promise<DriverView> {
    const driver = await this.deps.drivers.findById(actor.fleetId, id);
    if (!driver) throw FleetErrors.driverNotFound();
    const vehicles = await this.deps.vehicles.list(actor.fleetId);
    return toDriverView(driver, vehicles, this.deps.clock.now());
  }
}
