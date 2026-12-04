import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../../application/actor.js';
import { DomainError } from '../../domain/domain-error.js';
import type { RequestWithActor } from './current-actor.decorator.js';
import { ROLES } from './roles.decorator.js';

export const forbiddenRole = () =>
  new DomainError('FORBIDDEN_ROLE', 'Acesso permitido só ao dono da frota', 'forbidden');

/** Guard global que roda depois do JWT: confere o papel exigido por `@Roles()`. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles?.length) return true;
    const actor = ctx.switchToHttp().getRequest<RequestWithActor>().actor;
    if (!actor || !roles.includes(actor.role)) throw forbiddenRole();
    return true;
  }
}
