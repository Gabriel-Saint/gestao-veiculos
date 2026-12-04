import { FormControl } from '@angular/forms';
import { placaValidator } from './placa.validator';

describe('placaValidator', () => {
  const validar = (valor: string) => placaValidator(new FormControl(valor, { nonNullable: true }));

  it.each(['ABC1D23', 'abc1d23', 'ABC-1234', 'abc1234', ''])('aceita "%s"', (valor) => {
    expect(validar(valor)).toBeNull();
  });

  it.each(['AB12345', 'ABCD123', 'ABC12D3', 'ABC1'])('recusa "%s"', (valor) => {
    expect(validar(valor)).toEqual({ placa: true });
  });
});
