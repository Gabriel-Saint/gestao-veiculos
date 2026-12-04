import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { type MaintenancePlanView, toPlanView } from '../maintenance-view.js';

/** Planos do veículo, do mais urgente (menos km restantes) para o menos. */
export class ListMaintenancePlans {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'plans'>) {}

  async execute(actor: Actor, vehicleId: string): Promise<MaintenancePlanView[]> {
    const vehicle = await this.deps.vehicles.findById(actor.fleetId, vehicleId);
    if (!vehicle) throw FleetErrors.vehicleNotFound();
    const plans = await this.deps.plans.listByVehicle(actor.fleetId, vehicleId);
    return plans
      .map((p) => toPlanView(p, vehicle.currentKm))
      .sort((a, b) => a.remainingKm - b.remainingKm);
  }
}
