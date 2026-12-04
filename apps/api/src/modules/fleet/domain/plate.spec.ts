import { Plate } from './plate.js';

describe('Plate', () => {
  it('aceita Mercosul e mantém sem hífen', () => {
    const p = Plate.create('abc1d23');
    expect(p.value).toBe('ABC1D23');
    expect(p.display).toBe('ABC1D23');
  });

  it('aceita o formato antigo com hífen, espaços e minúsculas', () => {
    const p = Plate.create(' abc-1234 ');
    expect(p.value).toBe('ABC1234');
    expect(p.display).toBe('ABC-1234');
  });

  it.each(['AB12345', 'ABCD123', 'ABC12D3', '', 'ABC-12345'])('recusa "%s"', (raw) => {
    expect(() => Plate.create(raw)).toThrow(expect.objectContaining({ code: 'INVALID_PLATE' }));
  });

  it('compara pela forma normalizada', () => {
    expect(Plate.create('abc-1234').equals(Plate.create('ABC1234'))).toBe(true);
  });
});
