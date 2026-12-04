import type { Alert } from '../../domain/alert.js';

/** Avisos já enviados por e-mail, para não repetir o mesmo marco. */
export interface AlertLogRepository {
  /** Das chaves `kind|targetId|milestone` pedidas, as que já foram avisadas nesta frota. */
  sentKeys(fleetId: string, keys: string[]): Promise<Set<string>>;
  /** Registra os avisos; duplicados (corrida entre duas verificações) são ignorados. */
  record(fleetId: string, alerts: Alert[], sentAt: Date): Promise<void>;
}

export const ALERT_LOG_REPOSITORY = Symbol('AlertLogRepository');
