import type { DriverInvitations } from '../application/ports/driver-invitations.js';

/** Guarda os convites pedidos; `failing = true` simula falha de envio. */
export class FakeDriverInvitations implements DriverInvitations {
  readonly sent: string[] = [];
  failing = false;

  async send({ userId }: { userId: string }) {
    if (this.failing) throw new Error('SMTP fora do ar');
    this.sent.push(userId);
  }
}
