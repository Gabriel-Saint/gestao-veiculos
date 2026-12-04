import { AuthToken, type AuthTokenType } from '../domain/auth-token.js';
import { IdentityErrors } from '../domain/errors.js';
import type { User } from '../domain/user.js';
import type { IdentityDeps } from './identity-deps.js';

type Deps = Pick<IdentityDeps, 'tokens' | 'tokenGenerator' | 'clock' | 'ids'>;

/** Cria um token de e-mail novo, invalidando os anteriores do mesmo tipo. Devolve o valor puro. */
export async function issueEmailToken(
  deps: Deps,
  user: User,
  type: AuthTokenType,
): Promise<string> {
  const now = deps.clock.now();
  await deps.tokens.invalidateActive(user.id, type, now);
  const { value, hash } = deps.tokenGenerator.generate();
  await deps.tokens.save(
    AuthToken.issue({ id: deps.ids.next(), userId: user.id, type, tokenHash: hash, now }),
  );
  return value;
}

/** Busca e consome um token de e-mail do tipo esperado; qualquer problema vira INVALID_TOKEN. */
export async function consumeEmailToken(
  deps: Pick<IdentityDeps, 'tokens' | 'tokenGenerator' | 'clock'>,
  value: string,
  type: AuthTokenType,
): Promise<AuthToken> {
  const token = await deps.tokens.findByHash(deps.tokenGenerator.hash(value));
  if (!token || token.type !== type) throw IdentityErrors.invalidToken();
  token.use(deps.clock.now());
  await deps.tokens.save(token);
  return token;
}

export function link(appUrl: string, path: string, token: string): string {
  return `${appUrl}${path}?token=${encodeURIComponent(token)}`;
}
