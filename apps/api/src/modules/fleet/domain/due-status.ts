import { daysBetween } from '../../../shared/domain/local-date.js';

export type DueStatus = 'OK' | 'DUE_SOON' | 'OVERDUE';

/** Janela de "vence em breve", em dias (a mesma do maior marco de aviso da 005). */
export const DUE_SOON_DAYS = 30;

export interface DueState {
  dueDate: string;
  status: DueStatus;
  /** > 0 faltam, 0 vence hoje, < 0 venceu há |days| dias. */
  days: number;
}

/** Situação de um vencimento em relação a hoje (`YYYY-MM-DD` no fuso de negócio). */
export function dueStatus(dueDate: string, today: string): DueState {
  const days = daysBetween(today, dueDate);
  const status: DueStatus = days < 0 ? 'OVERDUE' : days <= DUE_SOON_DAYS ? 'DUE_SOON' : 'OK';
  return { dueDate, status, days };
}
