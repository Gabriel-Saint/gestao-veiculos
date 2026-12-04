import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { toOdometerPage, type OdometerPage } from '../vehicle-view.js';

export class ListOdometerReadings {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles'>) {}

  async execute(
    actor: Actor,
    vehicleId: string,
    page: { beforeKm?: number; limit: number },
  ): Promise<OdometerPage> {
    if (!(await this.deps.vehicles.findById(actor.fleetId, vehicleId))) {
      throw FleetErrors.vehicleNotFound();
    }
    const views = await this.deps.vehicles.listReadings(actor.fleetId, vehicleId, {
      beforeKm: page.beforeKm,
      limit: page.limit + 1,
    });
    return toOdometerPage(views, page.limit);
  }
}
