import { IdentityErrors } from '../../domain/errors.js';
import { PasswordPolicy } from '../../domain/password-policy.js';
import { consumeEmailToken } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';
import { type IssuedSession, startSession } from '../session-issuer.js';
import { findInvitedDriver } from './get-invite.js';

type Deps = Pick<
  IdentityDeps,
  | 'users'
  | 'tokens'
  | 'tokenGenerator'
  | 'hasher'
  | 'sessions'
  | 'accessTokens'
  | 'ids'
  | 'clock'
  | 'config'
>;

/** O motorista define a senha pelo link do convite: a conta fica ativa e a sessão já abre. */
export class AcceptInvite {
  constructor(private readonly deps: Deps) {}

  async execute(input: { token: string; password: string }): Promise<IssuedSession> {
    PasswordPolicy.check(input.password);
    const user = await findInvitedDriver(this.deps, input.token);
    try {
      await consumeEmailToken(this.deps, input.token, 'INVITE');
    } catch {
      // outra aba aceitou no meio do caminho
      throw IdentityErrors.invalidInvite();
    }
    user.changePassword(await this.deps.hasher.hash(input.password));
    user.activate();
    await this.deps.users.save(user);
    return startSession(this.deps, user);
  }
}
