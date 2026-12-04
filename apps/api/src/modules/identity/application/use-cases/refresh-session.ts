import { IdentityErrors } from '../../domain/errors.js';
import type { IdentityDeps } from '../identity-deps.js';
import { findSessionByToken, type IssuedSession, startSession } from '../session-issuer.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'sessions' | 'tokenGenerator' | 'accessTokens' | 'ids' | 'clock' | 'config'
>;

/** Troca o refresh por um novo (rotação). Tolera duas abas renovando em até 10 s. */
export class RefreshSession {
  constructor(private readonly deps: Deps) {}

  async execute(input: { refreshToken: string | undefined }): Promise<IssuedSession> {
    const now = this.deps.clock.now();
    const session = await findSessionByToken(this.deps, input.refreshToken);
    if (!session) throw IdentityErrors.invalidSession();

    const active = session.isActive(now);
    if (!active && !session.canBeReplayed(now)) throw IdentityErrors.invalidSession();

    const user = await this.deps.users.findById(session.userId);
    if (!user?.isActive) throw IdentityErrors.invalidSession();

    const issued = await startSession(this.deps, user);
    if (active) {
      session.rotate(issued.sessionId, now);
      await this.deps.sessions.save(session);
    }
    return issued;
  }
}
