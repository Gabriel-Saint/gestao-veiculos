import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { IS_PUBLIC } from '../../../../shared/infrastructure/http/public.decorator.js';
import type { RequestWithActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import type { AccessTokenPayload } from '../security/jwt-access-token-issuer.js';

/** Guard global: toda rota sem @Public() exige um access token válido. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<Request & RequestWithActor>();
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw unauthenticated();

    try {
      const p = this.jwt.verify<AccessTokenPayload>(token);
      req.actor = { userId: p.sub, role: p.role, fleetId: p.fleetId, sessionId: p.sid };
      return true;
    } catch {
      throw unauthenticated();
    }
  }
}

function unauthenticated() {
  return new UnauthorizedException({
    statusCode: 401,
    code: 'UNAUTHENTICATED',
    message: 'Faça login para continuar',
  });
}
