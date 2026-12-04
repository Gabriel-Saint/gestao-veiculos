import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Mesma regra da API: 8+ caracteres, ao menos uma letra e um número. */
export const senhaForteValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const valor = String(c.value ?? '');
  if (!valor) return null;
  if (valor.length < 8) return { minimo: true };
  if (!/\p{L}/u.test(valor)) return { semLetra: true };
  if (!/\d/.test(valor)) return { semNumero: true };
  return null;
};

export function senhasIguaisValidator(campo: string, confirmacao: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null =>
    grupo.get(campo)?.value === grupo.get(confirmacao)?.value ? null : { senhasDiferentes: true };
}

export const DICA_SENHA = 'Mínimo de 8 caracteres, com letra e número';
