import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';

export class DeleteMaintenancePlan {
  constructor(private readonly deps: Pick<FleetDeps, 'plans'>) {}

  async execute(actor: Actor, id: string): Promise<void> {
    if (!(await this.deps.plans.delete(actor.fleetId, id))) throw FleetErrors.planNotFound();
  }
}
