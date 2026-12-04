import { resetPasswordMail } from '../../../mail/application/templates/auth-emails.js';
import { Email } from '../../domain/email.js';
import { issueEmailToken, link } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'tokens' | 'tokenGenerator' | 'mail' | 'clock' | 'ids' | 'config'
>;

/** Envia o link de redefinição se a conta existir; para quem chama, a resposta é sempre igual. */
export class RequestPasswordReset {
  constructor(private readonly deps: Deps) {}

  async execute(input: { email: string }): Promise<void> {
    const user = await this.deps.users.findByEmail(Email.create(input.email).value);
    if (!user) return;
    const token = await issueEmailToken(this.deps, user, 'RESET_PASSWORD');
    await this.deps.mail.send(
      resetPasswordMail({
        to: user.email,
        name: user.name,
        link: link(this.deps.config.appUrl, '/redefinir-senha', token),
      }),
    );
  }
}
