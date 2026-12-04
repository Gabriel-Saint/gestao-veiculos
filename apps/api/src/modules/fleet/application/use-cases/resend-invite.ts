import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { sendInvite } from './driver-support.js';

/** Novo link de convite para motorista ainda pendente; os anteriores deixam de valer. */
export class ResendInvite {
  constructor(private readonly deps: Pick<FleetDeps, 'drivers' | 'invitations'>) {}

  async execute(actor: Actor, id: string): Promise<void> {
    const driver = await this.deps.drivers.findById(actor.fleetId, id);
    if (!driver) throw FleetErrors.driverNotFound();
    driver.assertCanResendInvite();
    await sendInvite(this.deps, driver.userId);
  }
}
