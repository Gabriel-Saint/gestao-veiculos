import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import {
  READINGS_PAGE,
  toOdometerPage,
  toVehicleDetail,
  type VehicleDetail,
} from '../vehicle-view.js';

export class GetVehicle {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'clock'>) {}

  async execute(actor: Actor, id: string): Promise<VehicleDetail> {
    const vehicle = await this.deps.vehicles.findById(actor.fleetId, id);
    if (!vehicle) throw FleetErrors.vehicleNotFound();
    const readings = await this.deps.vehicles.listReadings(actor.fleetId, id, {
      limit: READINGS_PAGE + 1,
    });
    return toVehicleDetail(vehicle, this.deps.clock.now(), toOdometerPage(readings, READINGS_PAGE));
  }
}
