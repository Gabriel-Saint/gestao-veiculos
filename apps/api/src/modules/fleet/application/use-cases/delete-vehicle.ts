import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';

/** Exclusão definitiva; o histórico de leituras vai junto. */
export class DeleteVehicle {
  constructor(private readonly deps: Pick<FleetDeps, 'vehicles'>) {}

  async execute(actor: Actor, id: string): Promise<void> {
    if (!(await this.deps.vehicles.delete(actor.fleetId, id))) throw FleetErrors.vehicleNotFound();
  }
}
