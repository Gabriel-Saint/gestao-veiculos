import { DomainError } from '../../../shared/domain/domain-error.js';
import { PasswordPolicy } from './password-policy.js';

function codeOf(fn: () => void): string | undefined {
  try {
    fn();
  } catch (e) {
    return (e as DomainError).code;
  }
  return undefined;
}

describe('PasswordPolicy', () => {
  it('aceita senha com 8+ caracteres, letra e número', () => {
    expect(() => PasswordPolicy.check('segredo123')).not.toThrow();
  });

  it.each([
    ['curto1', 'pelo menos 8'],
    ['somenteletras', 'número'],
    ['12345678', 'letra'],
  ])('recusa %j explicando (%s)', (senha, motivo) => {
    expect(codeOf(() => PasswordPolicy.check(senha))).toBe('WEAK_PASSWORD');
    expect(() => PasswordPolicy.check(senha)).toThrow(motivo);
  });
});
