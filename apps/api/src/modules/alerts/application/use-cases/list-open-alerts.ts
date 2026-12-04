import type { Actor } from '../../../../shared/application/actor.js';
import type { Alert } from '../../domain/alert.js';
import { openAlerts } from '../../domain/open-alerts.js';
import type { AlertsDeps } from '../alerts-deps.js';
import { loadFleet } from './fleet-snapshot.js';

/** Formato `AlertView` de `contracts/alerts-api.md`. */
export type AlertView = Pick<Alert, 'kind' | 'severity' | 'title' | 'detail' | 'link'>;

/** Alertas abertos da frota do dono, já avisados ou não, do mais urgente para o menos. */
export class ListOpenAlerts {
  constructor(
    private readonly deps: Pick<AlertsDeps, 'vehicles' | 'drivers' | 'plans' | 'clock'>,
  ) {}

  async execute(actor: Actor): Promise<AlertView[]> {
    const alerts = openAlerts(await loadFleet(this.deps, actor.fleetId), this.deps.clock.now());
    return alerts.map(({ kind, severity, title, detail, link }) => ({
      kind,
      severity,
      title,
      detail,
      link,
    }));
  }
}
