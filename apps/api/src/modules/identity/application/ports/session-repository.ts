import type { Session } from '../../domain/session.js';

export interface SessionRepository {
  save(session: Session): Promise<void>;
  findById(id: string): Promise<Session | null>;
  revokeAllForUser(userId: string, now: Date, exceptId?: string): Promise<void>;
}

export const SESSION_REPOSITORY = Symbol('SessionRepository');
