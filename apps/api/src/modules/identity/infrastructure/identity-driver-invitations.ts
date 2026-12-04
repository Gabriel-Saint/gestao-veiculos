import { Injectable, Logger } from '@nestjs/common';
import type { DriverInvitations } from '../../fleet/application/ports/driver-invitations.js';
import { SendDriverInvite } from '../application/use-cases/send-driver-invite.js';

/** A frota pede o convite pela porta; a identidade emite o link e envia. Falha vira log (constituição IV). */
@Injectable()
export class IdentityDriverInvitations implements DriverInvitations {
  private readonly logger = new Logger('DriverInvitations');

  constructor(private readonly sendDriverInvite: SendDriverInvite) {}

  async send(input: { userId: string }): Promise<void> {
    try {
      await this.sendDriverInvite.execute(input);
    } catch (error) {
      this.logger.error(`Falha ao emitir o convite de ${input.userId}: ${String(error)}`);
    }
  }
}
