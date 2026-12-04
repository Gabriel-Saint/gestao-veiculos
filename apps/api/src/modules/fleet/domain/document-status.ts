import { daysBetween } from '../../../shared/domain/local-date.js';

export type DocumentType = 'LICENSING' | 'IPVA' | 'INSURANCE';
export type DocumentStatus = 'NOT_SET' | 'OK' | 'DUE_SOON' | 'OVERDUE';

export const DOCUMENT_TYPES: readonly DocumentType[] = ['LICENSING', 'IPVA', 'INSURANCE'];

/** Janela de "vence em breve", em dias (a mesma do maior marco de aviso da 005). */
export const DUE_SOON_DAYS = 30;

export interface DocumentState {
  type: DocumentType;
  dueDate: string | null;
  status: DocumentStatus;
  /** > 0 faltam, 0 vence hoje, < 0 venceu há |days| dias; null sem data. */
  days: number | null;
}

/** Estado de um documento em relação a hoje (`YYYY-MM-DD` no fuso de negócio). */
export function documentStatus(
  type: DocumentType,
  dueDate: string | null,
  today: string,
): DocumentState {
  if (!dueDate) return { type, dueDate: null, status: 'NOT_SET', days: null };
  const days = daysBetween(today, dueDate);
  const status: DocumentStatus = days < 0 ? 'OVERDUE' : days <= DUE_SOON_DAYS ? 'DUE_SOON' : 'OK';
  return { type, dueDate, status, days };
}

/** O documento que mais pede atenção (vencido antes de vencendo; o mais urgente), ou null. */
export function attentionOf(documents: DocumentState[]): DocumentState | null {
  const urgent = documents.filter((d) => d.status === 'OVERDUE' || d.status === 'DUE_SOON');
  if (!urgent.length) return null;
  return urgent.reduce((a, b) => ((b.days ?? 0) < (a.days ?? 0) ? b : a));
}
