import type { Actor } from '../../../../shared/application/actor.js';
import { IdentityErrors } from '../../domain/errors.js';
import { type CurrentUser, toCurrentUser } from '../current-user.js';
import type { IdentityDeps } from '../identity-deps.js';

export class GetCurrentUser {
  constructor(private readonly deps: Pick<IdentityDeps, 'users'>) {}

  async execute(actor: Actor): Promise<CurrentUser> {
    const user = await this.deps.users.findById(actor.userId);
    if (!user) throw IdentityErrors.invalidSession();
    return toCurrentUser(user, (await this.deps.users.findFleetName(actor.fleetId)) ?? '');
  }
}
