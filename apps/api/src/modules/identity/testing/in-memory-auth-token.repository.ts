import type { AuthTokenRepository } from '../application/ports/auth-token-repository.js';
import { AuthToken, type AuthTokenType } from '../domain/auth-token.js';

export class InMemoryAuthTokenRepository implements AuthTokenRepository {
  readonly tokens = new Map<string, AuthToken>();

  async save(token: AuthToken) {
    this.tokens.set(token.id, clone(token));
  }

  async findByHash(tokenHash: string) {
    const t = [...this.tokens.values()].find((x) => x.tokenHash === tokenHash);
    return t ? clone(t) : null;
  }

  async invalidateActive(userId: string, type: AuthTokenType, now: Date) {
    for (const t of this.tokens.values()) {
      if (t.userId === userId && t.type === type && t.isUsable(now)) t.use(now);
    }
  }
}

const clone = (t: AuthToken) =>
  AuthToken.restore({
    id: t.id,
    userId: t.userId,
    type: t.type,
    tokenHash: t.tokenHash,
    expiresAt: t.expiresAt,
    usedAt: t.usedAt,
  });
