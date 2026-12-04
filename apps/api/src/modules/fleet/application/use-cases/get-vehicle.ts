import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { assignedScope } from '../vehicle-access.js';
import {
  READINGS_PAGE,
  toOdometerPage,
  toVehicleDetail,
  type VehicleDetail,
} from '../vehicle-view.js';

export class GetVehicle {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'drivers' | 'clock'>) {}

  async execute(actor: Actor, id: string): Promise<VehicleDetail> {
    const assignedTo = await assignedScope(this.deps, actor);
    const vehicle = await this.deps.vehicles.findById(actor.fleetId, id, assignedTo);
    if (!vehicle) throw FleetErrors.vehicleNotFound();
    const readings = await this.deps.vehicles.listReadings(actor.fleetId, id, {
      limit: READINGS_PAGE + 1,
    });
    const detail = toVehicleDetail(
      vehicle,
      this.deps.clock.now(),
      toOdometerPage(readings, READINGS_PAGE),
    );
    if (assignedTo) return detail;
    // só o dono vê quem dirige o veículo
    const drivers = (await this.deps.drivers.list(actor.fleetId))
      .filter((d) => d.vehicleIds.includes(id))
      .map((d) => ({ id: d.id, name: d.name }));
    return { ...detail, drivers };
  }
}
