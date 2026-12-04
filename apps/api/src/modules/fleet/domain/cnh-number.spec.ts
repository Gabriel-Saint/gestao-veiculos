import { CnhNumber } from './cnh-number.js';

describe('CnhNumber', () => {
  it('ignora pontos, hífens e espaços', () => {
    expect(CnhNumber.create(' 123.456.789-01 ').value).toBe('12345678901');
  });

  it.each(['1234567890', '123456789012', 'abcdefghijk', ''])('recusa "%s"', (raw) => {
    expect(() => CnhNumber.create(raw)).toThrow(expect.objectContaining({ code: 'INVALID_CNH' }));
  });
});
