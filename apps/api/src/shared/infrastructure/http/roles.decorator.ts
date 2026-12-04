import { SetMetadata } from '@nestjs/common';
import type { Role } from '../../application/actor.js';

export const ROLES = 'roles';

/** Restringe a rota (ou o controller) aos papéis informados. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
