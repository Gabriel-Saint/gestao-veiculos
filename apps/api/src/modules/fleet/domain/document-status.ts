import { DUE_SOON_DAYS, dueStatus } from './due-status.js';

export { DUE_SOON_DAYS };

export type DocumentType = 'LICENSING' | 'IPVA' | 'INSURANCE';
export type DocumentStatus = 'NOT_SET' | 'OK' | 'DUE_SOON' | 'OVERDUE';

export const DOCUMENT_TYPES: readonly DocumentType[] = ['LICENSING', 'IPVA', 'INSURANCE'];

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
  return { type, ...dueStatus(dueDate, today) };
}

/** O documento que mais pede atenção (vencido antes de vencendo; o mais urgente), ou null. */
export function attentionOf(documents: DocumentState[]): DocumentState | null {
  const urgent = documents.filter((d) => d.status === 'OVERDUE' || d.status === 'DUE_SOON');
  if (!urgent.length) return null;
  return urgent.reduce((a, b) => ((b.days ?? 0) < (a.days ?? 0) ? b : a));
}
