import { Pipe, type PipeTransform } from '@angular/core';

const ANTIGA = /^[A-Z]{3}\d{4}$/;

/** Maiúsculas, só letras e números, no máximo 7 caracteres. */
export function normalizarPlaca(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 7);
}

/**
 * Formata enquanto o usuário digita: hífen depois das letras quando o 5º caractere indica o
 * formato antigo (ABC-1234); no Mercosul (ABC1D23) fica sem hífen.
 */
export function formatarPlaca(valor: string): string {
  const p = normalizarPlaca(valor);
  const antiga = p.length >= 5 && /\d/.test(p[3]) && /\d/.test(p[4]);
  return antiga ? `${p.slice(0, 3)}-${p.slice(3)}` : p;
}

/** Exibe uma placa normalizada como "ABC1D23" ou "ABC-1234". */
@Pipe({ name: 'placa' })
export class PlacaPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '';
    const p = normalizarPlaca(valor);
    return ANTIGA.test(p) ? `${p.slice(0, 3)}-${p.slice(3)}` : p;
  }
}
