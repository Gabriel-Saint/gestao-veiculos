import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { normalizarPlaca } from '../pipes/placa.pipe';

const MERCOSUL = /^[A-Z]{3}\d[A-Z]\d{2}$/;
const ANTIGA = /^[A-Z]{3}\d{4}$/;

/** Mesmas regras do `Plate` da API: Mercosul (ABC1D23) ou antigo (ABC-1234). Vazio fica para o `required`. */
export function placaValidator(control: AbstractControl<string>): ValidationErrors | null {
  const valor = control.value ? normalizarPlaca(control.value) : '';
  if (!valor) return null;
  return MERCOSUL.test(valor) || ANTIGA.test(valor) ? null : { placa: true };
}
