/** Tipos do contrato `specs/005-manutencao-alertas/contracts/alerts-api.md`. */
export interface Alerta {
  kind: 'DOCUMENT' | 'CNH' | 'MAINTENANCE';
  severity: 'DUE_SOON' | 'OVERDUE';
  title: string;
  detail: string;
  /** Rota do front onde o dono resolve. */
  link: string;
}
