import { FakeMailSender } from '../../mail/infrastructure/fake-mail-sender.js';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { SequentialIds } from '../../../shared/testing/sequential-ids.js';
import type { IdentityConfig } from '../application/identity-config.js';
import { CryptoTokenGenerator } from '../infrastructure/security/crypto-token-generator.js';
import { FakeAccessTokenIssuer } from './fake-access-token-issuer.js';
import { FakeHasher } from './fake-hasher.js';
import { InMemoryAuthTokenRepository } from './in-memory-auth-token.repository.js';
import { InMemorySessionRepository } from './in-memory-session.repository.js';
import { InMemoryUserRepository } from './in-memory-user.repository.js';

/** Dependências dos casos de uso de identidade, todas em memória. */
export function identityTestKit(now = '2026-12-04T12:00:00Z') {
  const config: IdentityConfig = {
    appUrl: 'http://localhost:4200',
    accessTtlSeconds: 900,
    refreshDays: 7,
  };
  return {
    config,
    clock: new FixedClock(new Date(now)),
    ids: new SequentialIds(),
    mail: new FakeMailSender(),
    users: new InMemoryUserRepository(),
    tokens: new InMemoryAuthTokenRepository(),
    sessions: new InMemorySessionRepository(),
    hasher: new FakeHasher(),
    tokenGenerator: new CryptoTokenGenerator(),
    accessTokens: new FakeAccessTokenIssuer(),
  };
}

export type IdentityTestKit = ReturnType<typeof identityTestKit>;
