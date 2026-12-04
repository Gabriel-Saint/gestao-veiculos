import { FleetErrors } from './errors.js';

/** Número da CNH: só dígitos, exatamente 11 (pontos, hífens e espaços digitados são ignorados). */
export class CnhNumber {
  private constructor(readonly value: string) {}

  static create(raw: string): CnhNumber {
    const value = raw.replace(/\D/g, '');
    if (!/^\d{11}$/.test(value)) throw FleetErrors.invalidCnh();
    return new CnhNumber(value);
  }
}
