import { passwordChangedMail } from '../../../mail/application/templates/auth-emails.js';
import { IdentityErrors } from '../../domain/errors.js';
import { PasswordPolicy } from '../../domain/password-policy.js';
import { consumeEmailToken } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'tokens' | 'tokenGenerator' | 'sessions' | 'hasher' | 'mail' | 'clock'
>;

/** Troca a senha pelo link do e-mail e encerra todas as sessões do usuário. */
export class ResetPassword {
  constructor(private readonly deps: Deps) {}

  async execute(input: { token: string; password: string }): Promise<void> {
    PasswordPolicy.check(input.password);
    const token = await consumeEmailToken(this.deps, input.token, 'RESET_PASSWORD');
    const user = await this.deps.users.findById(token.userId);
    if (!user) throw IdentityErrors.invalidToken();

    user.changePassword(await this.deps.hasher.hash(input.password));
    user.activate();
    await this.deps.users.save(user);
    await this.deps.sessions.revokeAllForUser(user.id, this.deps.clock.now());
    await this.deps.mail.send(passwordChangedMail({ to: user.email, name: user.name }));
  }
}
