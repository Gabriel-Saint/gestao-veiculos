import type { Actor } from '../../../../shared/application/actor.js';
import type { FleetDeps } from '../fleet-deps.js';
import { type MaintenancePlanView, toPlanView } from '../maintenance-view.js';
import { findPlanWithVehicle } from './plan-support.js';

/** Só o intervalo muda; a última execução muda por `RegisterMaintenanceDone`. */
export class UpdateMaintenancePlan {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'plans'>) {}

  async execute(
    actor: Actor,
    id: string,
    input: { intervalKm: number },
  ): Promise<MaintenancePlanView> {
    const { plan, vehicle } = await findPlanWithVehicle(this.deps, actor, id);
    plan.changeInterval(input.intervalKm);
    await this.deps.plans.update(plan);
    return toPlanView(plan, vehicle.currentKm);
  }
}
