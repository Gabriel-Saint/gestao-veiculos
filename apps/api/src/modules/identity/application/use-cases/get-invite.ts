import { IdentityErrors } from '../../domain/errors.js';
import type { User } from '../../domain/user.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<IdentityDeps, 'users' | 'tokens' | 'tokenGenerator' | 'clock'>;

/** Confere um link de convite sem consumi-lo. Qualquer problema vira o mesmo `INVALID_TOKEN`. */
export async function findInvitedDriver(deps: Deps, value: string): Promise<User> {
  const token = await deps.tokens.findByHash(deps.tokenGenerator.hash(value));
  if (!token || token.type !== 'INVITE' || !token.isUsable(deps.clock.now())) {
    throw IdentityErrors.invalidInvite();
  }
  const user = await deps.users.findById(token.userId);
  if (!user || user.role !== 'DRIVER' || !user.fleetId) throw IdentityErrors.invalidInvite();
  return user;
}

/** Dados para a página de aceite: nome do motorista e da frota. */
export class GetInvite {
  constructor(private readonly deps: Deps) {}

  async execute(input: { token: string }): Promise<{ name: string; fleetName: string }> {
    const user = await findInvitedDriver(this.deps, input.token);
    return {
      name: user.name,
      fleetName: (await this.deps.users.findFleetName(user.fleetId!)) ?? '',
    };
  }
}
