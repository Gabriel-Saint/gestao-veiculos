import { FleetErrors } from './errors.js';

const MERCOSUL = /^[A-Z]{3}\d[A-Z]\d{2}$/;
const ANTIGA = /^[A-Z]{3}\d{4}$/;

/** Placa normalizada (maiúsculas, sem hífen nem espaços), no formato Mercosul ou antigo. */
export class Plate {
  private constructor(readonly value: string) {}

  static create(raw: string): Plate {
    const value = raw.replace(/[\s-]/g, '').toUpperCase();
    if (!MERCOSUL.test(value) && !ANTIGA.test(value)) throw FleetErrors.invalidPlate();
    return new Plate(value);
  }

  /** "ABC1D23" no Mercosul, "ABC-1234" no formato antigo. */
  get display(): string {
    return ANTIGA.test(this.value)
      ? `${this.value.slice(0, 3)}-${this.value.slice(3)}`
      : this.value;
  }

  equals(other: Plate): boolean {
    return this.value === other.value;
  }
}
