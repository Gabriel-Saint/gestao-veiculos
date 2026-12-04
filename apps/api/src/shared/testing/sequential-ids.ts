import type { IdGenerator } from '../application/ports/id-generator.js';

/** UUIDs previsíveis para testes. */
export class SequentialIds implements IdGenerator {
  private n = 0;

  next(): string {
    this.n += 1;
    return `00000000-0000-4000-8000-${this.n.toString().padStart(12, '0')}`;
  }
}
