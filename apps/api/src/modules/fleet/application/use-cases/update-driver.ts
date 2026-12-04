import type { Actor } from '../../../../shared/application/actor.js';
import type { DriverChanges } from '../../domain/driver.js';
import { FleetErrors } from '../../domain/errors.js';
import { type DriverView, toDriverView } from '../driver-view.js';
import type { FleetDeps } from '../fleet-deps.js';
import { fleetVehiclesCovering } from './driver-support.js';

/** Nome, CNH e o conjunto inteiro de veículos atribuídos; o e-mail não muda. */
export class UpdateDriver {
  constructor(private readonly deps: Pick<FleetDeps, 'drivers' | 'vehicles' | 'clock'>) {}

  async execute(actor: Actor, id: string, changes: DriverChanges): Promise<DriverView> {
    const driver = await this.deps.drivers.findById(actor.fleetId, id);
    if (!driver) throw FleetErrors.driverNotFound();
    driver.update(changes);
    const vehicles = await fleetVehiclesCovering(this.deps, actor.fleetId, driver.vehicleIds);
    await this.deps.drivers.update(driver);
    return toDriverView(driver, vehicles, this.deps.clock.now());
  }
}
