import type { Actor } from '../../../../shared/application/actor.js';
import { type DriverView, toDriverView } from '../driver-view.js';
import type { FleetDeps } from '../fleet-deps.js';

export class ListDrivers {
  constructor(private readonly deps: Pick<FleetDeps, 'drivers' | 'vehicles' | 'clock'>) {}

  async execute(actor: Actor): Promise<DriverView[]> {
    const [drivers, vehicles] = await Promise.all([
      this.deps.drivers.list(actor.fleetId),
      this.deps.vehicles.list(actor.fleetId),
    ]);
    const now = this.deps.clock.now();
    return drivers.map((d) => toDriverView(d, vehicles, now));
  }
}
