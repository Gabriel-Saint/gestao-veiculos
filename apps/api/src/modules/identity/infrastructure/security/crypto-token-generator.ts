import { createHash, randomBytes } from 'node:crypto';
import type { TokenGenerator } from '../../application/ports/token-generator.js';

/** 32 bytes aleatórios em base64url; guarda-se só o SHA-256. */
export class CryptoTokenGenerator implements TokenGenerator {
  generate() {
    const value = randomBytes(32).toString('base64url');
    return { value, hash: this.hash(value) };
  }

  hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
