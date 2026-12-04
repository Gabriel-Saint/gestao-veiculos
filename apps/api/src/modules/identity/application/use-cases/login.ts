import { Email } from '../../domain/email.js';
import { IdentityErrors } from '../../domain/errors.js';
import type { IdentityDeps } from '../identity-deps.js';
import { type IssuedSession, startSession } from '../session-issuer.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'hasher' | 'sessions' | 'tokenGenerator' | 'accessTokens' | 'ids' | 'clock' | 'config'
>;

export class Login {
  /** Hash de uma senha qualquer, para gastar o mesmo tempo quando o e-mail não existe (SC-004). */
  private dummyHash?: Promise<string>;

  constructor(private readonly deps: Deps) {}

  async execute(input: { email: string; password: string }): Promise<IssuedSession> {
    const user = await this.findUser(input.email);
    if (!user?.passwordHash) {
      this.dummyHash ??= this.deps.hasher.hash('senha-que-nao-existe-1');
      await this.deps.hasher.verify(await this.dummyHash, input.password);
      throw IdentityErrors.invalidCredentials();
    }
    if (!(await this.deps.hasher.verify(user.passwordHash, input.password))) {
      throw IdentityErrors.invalidCredentials();
    }
    if (!user.isActive) throw IdentityErrors.emailNotConfirmed();
    return startSession(this.deps, user);
  }

  private async findUser(raw: string) {
    try {
      return await this.deps.users.findByEmail(Email.create(raw).value);
    } catch {
      return null;
    }
  }
}
