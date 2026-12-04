import type { Actor } from '../../../../shared/application/actor.js';
import type { FleetDeps } from '../fleet-deps.js';
import { type MaintenancePlanView, toPlanView } from '../maintenance-view.js';
import { findPlanWithVehicle } from './plan-support.js';

/** Registra a manutenção feita: a próxima passa a ser km + intervalo. */
export class RegisterMaintenanceDone {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles' | 'plans' | 'clock'>) {}

  async execute(
    actor: Actor,
    id: string,
    input: { km: number; date?: string },
  ): Promise<MaintenancePlanView> {
    const { plan, vehicle } = await findPlanWithVehicle(this.deps, actor, id);
    plan.registerDone(input.km, input.date, vehicle, this.deps.clock.now());
    await this.deps.plans.update(plan);
    return toPlanView(plan, vehicle.currentKm);
  }
}
