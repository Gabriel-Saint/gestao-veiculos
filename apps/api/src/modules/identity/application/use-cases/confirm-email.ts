import { IdentityErrors } from '../../domain/errors.js';
import { consumeEmailToken } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<IdentityDeps, 'users' | 'tokens' | 'tokenGenerator' | 'clock'>;

export class ConfirmEmail {
  constructor(private readonly deps: Deps) {}

  async execute(input: { token: string }): Promise<void> {
    const token = await consumeEmailToken(this.deps, input.token, 'CONFIRM_EMAIL');
    const user = await this.deps.users.findById(token.userId);
    if (!user) throw IdentityErrors.invalidToken();
    user.activate();
    await this.deps.users.save(user);
  }
}
