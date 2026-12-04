import type { Role } from '../../../shared/application/actor.js';
import type { User } from '../domain/user.js';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  fleet: { id: string; name: string };
}

export function toCurrentUser(user: User, fleetName: string): CurrentUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    fleet: { id: user.fleetId ?? '', name: fleetName },
  };
}
