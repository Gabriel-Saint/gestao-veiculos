import type { PasswordHasher } from '../application/ports/password-hasher.js';

/** Hash previsível e rápido; conta as verificações para testar tempo constante no login. */
export class FakeHasher implements PasswordHasher {
  verifications = 0;

  async hash(password: string) {
    return `hash:${password}`;
  }

  async verify(hash: string, password: string) {
    this.verifications += 1;
    return hash === `hash:${password}`;
  }
}
