import { IdentityErrors } from './errors.js';

const FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** E-mail normalizado: minúsculas e sem espaços nas pontas. */
export class Email {
  private constructor(readonly value: string) {}

  static create(raw: string): Email {
    const value = raw.trim().toLowerCase();
    if (value.length > 254 || !FORMAT.test(value)) throw IdentityErrors.invalidEmail();
    return new Email(value);
  }
}
