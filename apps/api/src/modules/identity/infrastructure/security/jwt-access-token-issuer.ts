import type { JwtService } from '@nestjs/jwt';
import type { Actor } from '../../../../shared/application/actor.js';
import type { AccessTokenIssuer } from '../../application/ports/access-token-issuer.js';

export interface AccessTokenPayload {
  sub: string;
  role: Actor['role'];
  fleetId: string;
  sid: string;
}

export class JwtAccessTokenIssuer implements AccessTokenIssuer {
  constructor(
    private readonly jwt: JwtService,
    private readonly ttlSeconds: number,
  ) {}

  issue(actor: Actor) {
    const payload: AccessTokenPayload = {
      sub: actor.userId,
      role: actor.role,
      fleetId: actor.fleetId,
      sid: actor.sessionId,
    };
    return {
      token: this.jwt.sign(payload, { expiresIn: this.ttlSeconds }),
      expiresIn: this.ttlSeconds,
    };
  }
}
