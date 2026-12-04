import { IdentityErrors } from './errors.js';

/** Mínimo de 8 caracteres, com pelo menos uma letra e um número. */
export const PasswordPolicy = {
  check(password: string): void {
    if (password.length < 8) throw IdentityErrors.weakPassword('use pelo menos 8 caracteres');
    if (!/\p{L}/u.test(password)) throw IdentityErrors.weakPassword('inclua pelo menos uma letra');
    if (!/\d/.test(password)) throw IdentityErrors.weakPassword('inclua pelo menos um número');
  },
};
