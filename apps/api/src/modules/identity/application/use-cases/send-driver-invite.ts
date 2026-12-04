import { driverInviteMail } from '../../../mail/application/templates/auth-emails.js';
import { issueEmailToken, link } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'tokens' | 'tokenGenerator' | 'mail' | 'clock' | 'ids' | 'config'
>;

/** Emite um link de convite (72 h; invalida os anteriores) e envia o e-mail ao motorista pendente. */
export class SendDriverInvite {
  constructor(private readonly deps: Deps) {}

  async execute(input: { userId: string }): Promise<void> {
    const user = await this.deps.users.findById(input.userId);
    if (!user || user.role !== 'DRIVER' || user.isActive || !user.fleetId) return;
    const token = await issueEmailToken(this.deps, user, 'INVITE');
    await this.deps.mail.send(
      driverInviteMail({
        to: user.email,
        name: user.name,
        fleetName: (await this.deps.users.findFleetName(user.fleetId)) ?? '',
        link: link(this.deps.config.appUrl, '/aceitar-convite', token),
      }),
    );
  }
}
