import type { AuthToken, AuthTokenType } from '../../domain/auth-token.js';

export interface AuthTokenRepository {
  save(token: AuthToken): Promise<void>;
  findByHash(tokenHash: string): Promise<AuthToken | null>;
  /** Marca como usados os tokens ainda válidos do usuário e tipo (só o mais novo vale). */
  invalidateActive(userId: string, type: AuthTokenType, now: Date): Promise<void>;
}

export const AUTH_TOKEN_REPOSITORY = Symbol('AuthTokenRepository');
