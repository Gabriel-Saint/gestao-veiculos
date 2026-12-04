import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import { MaintenancePlan, type MaintenanceType } from '../../domain/maintenance-plan.js';
import type { FleetDeps } from '../fleet-deps.js';
import { type MaintenancePlanView, toPlanView } from '../maintenance-view.js';

export interface CreatePlanInput {
  type: MaintenanceType;
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt?: string;
}

/** Um plano por tipo em cada veículo. */
export class CreateMaintenancePlan {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'plans' | 'clock' | 'ids'>) {}

  async execute(
    actor: Actor,
    vehicleId: string,
    input: CreatePlanInput,
  ): Promise<MaintenancePlanView> {
    const vehicle = await this.deps.vehicles.findById(actor.fleetId, vehicleId);
    if (!vehicle) throw FleetErrors.vehicleNotFound();

    const plan = MaintenancePlan.create(
      { id: this.deps.ids.next(), ...input },
      vehicle,
      this.deps.clock.now(),
    );
    const existing = await this.deps.plans.listByVehicle(actor.fleetId, vehicleId);
    if (existing.some((p) => p.type === plan.type)) throw FleetErrors.planTypeTaken(plan.name);

    await this.deps.plans.create(plan);
    return toPlanView(plan, vehicle.currentKm);
  }
}
