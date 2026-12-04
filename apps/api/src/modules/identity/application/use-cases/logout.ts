import type { IdentityDeps } from '../identity-deps.js';
import { findSessionByToken } from '../session-issuer.js';

/** Encerra só a sessão do navegador atual; cookie inválido é ignorado. */
export class Logout {
  constructor(private readonly deps: Pick<IdentityDeps, 'sessions' | 'tokenGenerator' | 'clock'>) {}

  async execute(input: { refreshToken: string | undefined }): Promise<void> {
    const session = await findSessionByToken(this.deps, input.refreshToken);
    if (!session) return;
    session.revoke(this.deps.clock.now());
    await this.deps.sessions.save(session);
  }
}
