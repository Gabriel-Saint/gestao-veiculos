/** Fuso usado para decidir "que dia é hoje" nas regras de vencimento. */
export const BUSINESS_TIME_ZONE = 'America/Sao_Paulo';

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Data civil (`YYYY-MM-DD`) de um instante no fuso dado. */
export function localDate(now: Date, timeZone = BUSINESS_TIME_ZONE): string {
  // en-CA formata como YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Verdadeiro se `value` é uma data civil válida no formato `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Dias de `from` até `to` (positivo se `to` for depois). Ambas `YYYY-MM-DD`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

export function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}
