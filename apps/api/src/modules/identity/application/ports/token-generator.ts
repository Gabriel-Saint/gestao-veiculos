export interface TokenGenerator {
  /** Valor aleatório para enviar ao usuário e o hash que fica guardado. */
  generate(): { value: string; hash: string };
  hash(value: string): string;
}

export const TOKEN_GENERATOR = Symbol('TokenGenerator');
