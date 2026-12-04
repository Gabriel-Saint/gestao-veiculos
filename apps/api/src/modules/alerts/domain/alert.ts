export type AlertKind = 'DOCUMENT' | 'CNH' | 'MAINTENANCE';
export type AlertSeverity = 'DUE_SOON' | 'OVERDUE';

/** Alerta aberto. `kind|targetId|milestone` identifica o aviso (não se repete). */
export interface Alert {
  kind: AlertKind;
  /** `vehicleId:IPVA`, `driverId` ou `planId`. */
  targetId: string;
  /** `D15@2026-12-14`, `OVERDUE@…`, `SOON@50000`, `LATE@50000`. */
  milestone: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  /** Rota do front onde o dono resolve. */
  link: string;
  /** Dias (documento, CNH) ou km (manutenção) restantes; menor = mais urgente. */
  urgency: number;
}

export const alertKey = (a: Pick<Alert, 'kind' | 'targetId' | 'milestone'>) =>
  `${a.kind}|${a.targetId}|${a.milestone}`;

export type DateMilestone = 'D30' | 'D15' | 'D7' | 'OVERDUE';

/** Marco de um vencimento: D30 16..30, D15 8..15, D7 0..7, OVERDUE < 0; nada acima de 30 dias. */
export function documentMilestone(days: number): DateMilestone | null {
  if (days < 0) return 'OVERDUE';
  if (days <= 7) return 'D7';
  if (days <= 15) return 'D15';
  if (days <= 30) return 'D30';
  return null;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const brDate = (iso: string) => iso.split('-').reverse().join('/');
const km = (n: number) => `${n.toLocaleString('pt-BR')} km`;

/** "venceu há 1 dia (03/12/2026)", "vence hoje (04/12/2026)", "vence em 10 dias (14/12/2026)". */
export function dueDetail(days: number, dueDate: string): string {
  const quando =
    days < 0
      ? `venceu há ${plural(-days, 'dia', 'dias')}`
      : days === 0
        ? 'vence hoje'
        : `vence em ${plural(days, 'dia', 'dias')}`;
  return `${quando} (${brDate(dueDate)})`;
}

/** "faltam 400 km (próxima aos 50.000 km)" ou "atrasada há 100 km (…)". */
export function maintenanceDetail(remainingKm: number, nextKm: number): string {
  const quanto = remainingKm < 0 ? `atrasada há ${km(-remainingKm)}` : `faltam ${km(remainingKm)}`;
  return `${quanto} (próxima aos ${km(nextKm)})`;
}

/** Vencidos antes; depois o mais urgente primeiro. */
export function compareAlerts(a: Alert, b: Alert): number {
  if (a.severity !== b.severity) return a.severity === 'OVERDUE' ? -1 : 1;
  return a.urgency - b.urgency || a.title.localeCompare(b.title);
}
