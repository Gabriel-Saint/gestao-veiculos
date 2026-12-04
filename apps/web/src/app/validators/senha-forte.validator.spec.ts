import { FormControl, FormGroup } from '@angular/forms';
import { senhaForteValidator, senhasIguaisValidator } from './senha-forte.validator';

describe('senhaForteValidator', () => {
  const validar = (v: string) => senhaForteValidator(new FormControl(v));

  it('aceita 8+ caracteres com letra e número', () => {
    expect(validar('segredo123')).toBeNull();
  });

  it('aponta cada regra que falta', () => {
    expect(validar('abc1')).toEqual({ minimo: true });
    expect(validar('somenteletras')).toEqual({ semNumero: true });
    expect(validar('12345678')).toEqual({ semLetra: true });
  });

  it('deixa campo vazio para o required', () => {
    expect(validar('')).toBeNull();
  });
});

describe('senhasIguaisValidator', () => {
  it('marca o grupo quando a confirmação difere', () => {
    const grupo = new FormGroup(
      { senha: new FormControl('segredo123'), confirmacao: new FormControl('outra123') },
      { validators: senhasIguaisValidator('senha', 'confirmacao') },
    );
    expect(grupo.errors).toEqual({ senhasDiferentes: true });
    grupo.controls.confirmacao.setValue('segredo123');
    expect(grupo.errors).toBeNull();
  });
});
