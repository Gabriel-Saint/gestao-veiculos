import type { Actor } from '../../../shared/application/actor.js';
import { FleetErrors } from '../domain/errors.js';
import type { FleetDeps } from './fleet-deps.js';

/**
 * O que o ator pode ver dos veículos da frota: o dono vê todos (`undefined`); o motorista, só os
 * atribuídos a ele (seu `userId`). Motorista sem perfil (removido com token ainda válido) → `SESSION_ENDED`.
 */
export async function assignedScope(
  deps: Pick<FleetDeps, 'drivers'>,
  actor: Actor,
): Promise<string | undefined> {
  if (actor.role !== 'DRIVER') return undefined;
  if (!(await deps.drivers.findByUserId(actor.fleetId, actor.userId))) {
    throw FleetErrors.sessionEnded();
  }
  return actor.userId;
}
