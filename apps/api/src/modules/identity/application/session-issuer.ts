import { IdentityErrors } from '../domain/errors.js';
import { Session } from '../domain/session.js';
import type { User } from '../domain/user.js';
import { type CurrentUser, toCurrentUser } from './current-user.js';
import type { IdentityDeps } from './identity-deps.js';

export interface IssuedSession {
  accessToken: string;
  expiresIn: number;
  /** `<sessionId>.<segredo>`; vai só no cookie httpOnly. */
  refreshToken: string;
  sessionId: string;
  user: CurrentUser;
}

type Deps = Pick<
  IdentityDeps,
  'sessions' | 'tokenGenerator' | 'accessTokens' | 'ids' | 'clock' | 'config' | 'users'
>;

/** Abre uma sessão: grava o hash do refresh e emite o access token. */
export async function startSession(deps: Deps, user: User): Promise<IssuedSession> {
  if (!user.fleetId) throw IdentityErrors.invalidSession();
  const { value, hash } = deps.tokenGenerator.generate();
  const session = Session.start({
    id: deps.ids.next(),
    userId: user.id,
    tokenHash: hash,
    now: deps.clock.now(),
    days: deps.config.refreshDays,
  });
  await deps.sessions.save(session);

  const { token, expiresIn } = deps.accessTokens.issue({
    userId: user.id,
    role: user.role,
    fleetId: user.fleetId,
    sessionId: session.id,
  });
  const fleetName = (await deps.users.findFleetName(user.fleetId)) ?? '';
  return {
    accessToken: token,
    expiresIn,
    refreshToken: `${session.id}.${value}`,
    sessionId: session.id,
    user: toCurrentUser(user, fleetName),
  };
}

/** Separa e confere `<sessionId>.<segredo>`; devolve a sessão só se o segredo bater. */
export async function findSessionByToken(
  deps: Pick<IdentityDeps, 'sessions' | 'tokenGenerator'>,
  refreshToken: string | undefined,
): Promise<Session | null> {
  const [id, secret, ...rest] = (refreshToken ?? '').split('.');
  if (!id || !secret || rest.length > 0) return null;
  const session = await deps.sessions.findById(id);
  if (!session || session.tokenHash !== deps.tokenGenerator.hash(secret)) return null;
  return session;
}
