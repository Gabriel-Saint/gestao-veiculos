import { DomainError } from '../../../shared/domain/domain-error.js';
import { Email } from './email.js';

describe('Email', () => {
  it('normaliza maiúsculas e espaços', () => {
    expect(Email.create('  Ana@Exemplo.COM ').value).toBe('ana@exemplo.com');
  });

  it.each(['', 'ana', 'ana@', '@exemplo.com', 'ana @exemplo.com', `${'a'.repeat(250)}@x.com`])(
    'recusa %j',
    (raw) => {
      expect(() => Email.create(raw)).toThrow(DomainError);
      try {
        Email.create(raw);
      } catch (e) {
        expect((e as DomainError).code).toBe('INVALID_EMAIL');
      }
    },
  );
});
