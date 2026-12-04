import type { SessionRepository } from '../application/ports/session-repository.js';
import { Session } from '../domain/session.js';

export class InMemorySessionRepository implements SessionRepository {
  readonly sessions = new Map<string, Session>();

  async save(session: Session) {
    this.sessions.set(session.id, clone(session));
  }

  async findById(id: string) {
    const s = this.sessions.get(id);
    return s ? clone(s) : null;
  }

  async revokeAllForUser(userId: string, now: Date, exceptId?: string) {
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.id !== exceptId) s.revoke(now);
    }
  }
}

const clone = (s: Session) =>
  Session.restore({
    id: s.id,
    userId: s.userId,
    tokenHash: s.tokenHash,
    expiresAt: s.expiresAt,
    revokedAt: s.revokedAt,
    replacedById: s.replacedById,
  });
