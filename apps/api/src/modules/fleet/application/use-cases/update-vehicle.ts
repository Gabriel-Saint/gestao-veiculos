import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { VehicleChanges } from '../../domain/vehicle.js';
import type { FleetDeps } from '../fleet-deps.js';
import {
  READINGS_PAGE,
  toOdometerPage,
  toVehicleDetail,
  type VehicleDetail,
} from '../vehicle-view.js';

/** Edita dados e vencimentos. A quilometragem não passa por aqui. */
export class UpdateVehicle {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'clock'>) {}

  async execute(actor: Actor, id: string, changes: VehicleChanges): Promise<VehicleDetail> {
    const now = this.deps.clock.now();
    const vehicle = await this.deps.vehicles.findById(actor.fleetId, id);
    if (!vehicle) throw FleetErrors.vehicleNotFound();

    vehicle.update(changes, now);
    if (await this.deps.vehicles.existsPlate(actor.fleetId, vehicle.plate.value, vehicle.id)) {
      throw FleetErrors.plateTaken();
    }
    await this.deps.vehicles.update(vehicle);

    const readings = await this.deps.vehicles.listReadings(actor.fleetId, id, {
      limit: READINGS_PAGE + 1,
    });
    return toVehicleDetail(vehicle, now, toOdometerPage(readings, READINGS_PAGE));
  }
}
