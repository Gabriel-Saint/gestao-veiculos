import type { Actor } from '../../../../shared/application/actor.js';

export interface AccessTokenIssuer {
  issue(actor: Actor): { token: string; expiresIn: number };
}

export const ACCESS_TOKEN_ISSUER = Symbol('AccessTokenIssuer');
