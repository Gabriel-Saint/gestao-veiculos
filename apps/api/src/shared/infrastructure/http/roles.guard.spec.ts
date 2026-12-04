import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Actor } from '../../application/actor.js';
import { RolesGuard } from './roles.guard.js';

function contexto(roles: string[] | undefined, actor?: Partial<Actor>): ExecutionContext {
  const handler = () => undefined;
  if (roles) Reflect.defineMetadata('roles', roles, handler);
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ actor }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('rota sem @Roles passa', () => {
    expect(guard.canActivate(contexto(undefined, { role: 'DRIVER' }))).toBe(true);
  });

  it('papel permitido passa', () => {
    expect(guard.canActivate(contexto(['OWNER'], { role: 'OWNER' }))).toBe(true);
  });

  it('papel fora da lista recebe FORBIDDEN_ROLE', () => {
    expect(() => guard.canActivate(contexto(['OWNER'], { role: 'DRIVER' }))).toThrow(
      expect.objectContaining({ code: 'FORBIDDEN_ROLE', kind: 'forbidden' }),
    );
  });
});
