import { formatarPlaca, normalizarPlaca, PlacaPipe } from './placa.pipe';

describe('placa', () => {
  it('normaliza tirando hífen, espaço e minúsculas', () => {
    expect(normalizarPlaca(' abc-1d23 ')).toBe('ABC1D23');
  });

  it.each([
    ['abc', 'ABC'],
    ['abc1', 'ABC1'],
    ['abc12', 'ABC-12'],
    ['abc1234', 'ABC-1234'],
    ['abc1d', 'ABC1D'],
    ['abc1d23', 'ABC1D23'],
    ['abc1d234', 'ABC1D23'],
  ])('formata "%s" ao digitar como "%s"', (entrada, saida) => {
    expect(formatarPlaca(entrada)).toBe(saida);
  });

  it('pipe exibe o formato antigo com hífen e o Mercosul sem', () => {
    const pipe = new PlacaPipe();
    expect(pipe.transform('ABC1234')).toBe('ABC-1234');
    expect(pipe.transform('ABC1D23')).toBe('ABC1D23');
    expect(pipe.transform(null)).toBe('');
  });
});
