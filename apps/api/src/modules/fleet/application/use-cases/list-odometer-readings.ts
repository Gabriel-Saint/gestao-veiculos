import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { assignedScope } from '../vehicle-access.js';
import { toOdometerPage, type OdometerPage } from '../vehicle-view.js';

export class ListOdometerReadings {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'drivers'>) {}

  async execute(
    actor: Actor,
    vehicleId: string,
    page: { beforeKm?: number; limit: number },
  ): Promise<OdometerPage> {
    const assignedTo = await assignedScope(this.deps, actor);
    if (!(await this.deps.vehicles.findById(actor.fleetId, vehicleId, assignedTo))) {
      throw FleetErrors.vehicleNotFound();
    }
    const views = await this.deps.vehicles.listReadings(actor.fleetId, vehicleId, {
      beforeKm: page.beforeKm,
      limit: page.limit + 1,
    });
    return toOdometerPage(views, page.limit);
  }
}
