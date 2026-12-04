import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';

/** Remove o motorista e a conta dele; as leituras que registrou ficam no histórico sem autor. */
export class RemoveDriver {
  constructor(private readonly deps: Pick<FleetDeps, 'drivers'>) {}

  async execute(actor: Actor, id: string): Promise<void> {
    if (!(await this.deps.drivers.delete(actor.fleetId, id))) throw FleetErrors.driverNotFound();
  }
}
