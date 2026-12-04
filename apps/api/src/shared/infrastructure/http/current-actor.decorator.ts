import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Actor } from '../../application/actor.js';

export type RequestWithActor = { actor?: Actor };

/** Actor posto na requisição pelo guard de JWT. Única fonte de usuário, papel e frota. */
export const CurrentActor = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<RequestWithActor>().actor;
  if (!actor) throw new Error('CurrentActor usado em rota pública');
  return actor;
});
