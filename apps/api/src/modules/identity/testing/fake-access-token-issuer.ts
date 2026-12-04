import type { Actor } from '../../../shared/application/actor.js';
import type { AccessTokenIssuer } from '../application/ports/access-token-issuer.js';

export class FakeAccessTokenIssuer implements AccessTokenIssuer {
  issue(actor: Actor) {
    return { token: `access:${actor.userId}:${actor.sessionId}`, expiresIn: 900 };
  }
}
