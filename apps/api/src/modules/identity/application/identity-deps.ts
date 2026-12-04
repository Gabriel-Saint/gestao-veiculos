import type { Clock } from '../../../shared/application/ports/clock.js';
import type { IdGenerator } from '../../../shared/application/ports/id-generator.js';
import type { MailSender } from '../../mail/application/ports/mail-sender.js';
import type { IdentityConfig } from './identity-config.js';
import type { AccessTokenIssuer } from './ports/access-token-issuer.js';
import type { AuthTokenRepository } from './ports/auth-token-repository.js';
import type { PasswordHasher } from './ports/password-hasher.js';
import type { SessionRepository } from './ports/session-repository.js';
import type { TokenGenerator } from './ports/token-generator.js';
import type { UserRepository } from './ports/user-repository.js';

/** Todas as portas que os casos de uso de identidade podem pedir. */
export interface IdentityDeps {
  config: IdentityConfig;
  clock: Clock;
  ids: IdGenerator;
  mail: MailSender;
  users: UserRepository;
  tokens: AuthTokenRepository;
  sessions: SessionRepository;
  hasher: PasswordHasher;
  tokenGenerator: TokenGenerator;
  accessTokens: AccessTokenIssuer;
}
