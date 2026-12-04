import type { Actor } from '../../../../shared/application/actor.js';
import { passwordChangedMail } from '../../../mail/application/templates/auth-emails.js';
import { IdentityErrors } from '../../domain/errors.js';
import { PasswordPolicy } from '../../domain/password-policy.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<IdentityDeps, 'users' | 'sessions' | 'hasher' | 'mail' | 'clock'>;

/** Troca a senha de quem está logado: mantém a sessão atual e encerra as demais. */
export class ChangePassword {
  constructor(private readonly deps: Deps) {}

  async execute(
    actor: Actor,
    input: { currentPassword: string; newPassword: string },
  ): Promise<void> {
    const user = await this.deps.users.findById(actor.userId);
    if (!user?.passwordHash) throw IdentityErrors.invalidSession();

    if (!(await this.deps.hasher.verify(user.passwordHash, input.currentPassword))) {
      throw IdentityErrors.wrongCurrentPassword();
    }
    if (input.newPassword === input.currentPassword) throw IdentityErrors.samePassword();
    PasswordPolicy.check(input.newPassword);

    user.changePassword(await this.deps.hasher.hash(input.newPassword));
    await this.deps.users.save(user);
    await this.deps.sessions.revokeAllForUser(user.id, this.deps.clock.now(), actor.sessionId);
    await this.deps.mail.send(passwordChangedMail({ to: user.email, name: user.name }));
  }
}
