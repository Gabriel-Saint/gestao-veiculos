export type DomainErrorKind =
  'validation' | 'not_found' | 'conflict' | 'unauthorized' | 'forbidden' | 'unprocessable';

/** Erro de regra de negócio. O filtro HTTP traduz `kind` em status. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly kind: DomainErrorKind = 'unprocessable',
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
