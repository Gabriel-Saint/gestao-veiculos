import { confirmEmailMail } from '../../../mail/application/templates/auth-emails.js';
import { Email } from '../../domain/email.js';
import { issueEmailToken, link } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'tokens' | 'tokenGenerator' | 'mail' | 'clock' | 'ids' | 'config'
>;

/** Só contas pendentes recebem; a resposta é sempre a mesma (FR-006). */
export class ResendConfirmation {
  constructor(private readonly deps: Deps) {}

  async execute(input: { email: string }): Promise<void> {
    const user = await this.deps.users.findByEmail(Email.create(input.email).value);
    if (!user || user.isActive) return;
    const token = await issueEmailToken(this.deps, user, 'CONFIRM_EMAIL');
    await this.deps.mail.send(
      confirmEmailMail({
        to: user.email,
        name: user.name,
        link: link(this.deps.config.appUrl, '/confirmar-email', token),
      }),
    );
  }
}
