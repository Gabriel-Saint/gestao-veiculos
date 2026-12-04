/** Envio do e-mail de convite (emite um link novo e invalida os anteriores). Implementado pela identidade. */
export interface DriverInvitations {
  send(input: { userId: string }): Promise<void>;
}

export const DRIVER_INVITATIONS = Symbol('DriverInvitations');
