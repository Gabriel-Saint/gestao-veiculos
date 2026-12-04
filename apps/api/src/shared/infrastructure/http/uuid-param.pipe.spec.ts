import { DomainError } from '../../domain/domain-error.js';
import { UuidParamPipe } from './uuid-param.pipe.js';

describe('UuidParamPipe', () => {
  const pipe = new UuidParamPipe(() => new DomainError('X_NOT_FOUND', 'não achei', 'not_found'));

  it('aceita UUID e devolve em minúsculas', () => {
    expect(pipe.transform('9F1C2A3B-0000-4000-8000-000000000001')).toBe(
      '9f1c2a3b-0000-4000-8000-000000000001',
    );
  });

  it('id malformado vira o erro de não encontrado', () => {
    expect(() => pipe.transform('123')).toThrow(expect.objectContaining({ code: 'X_NOT_FOUND' }));
  });
});
