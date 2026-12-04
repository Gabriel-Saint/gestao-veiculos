import { alertsSummaryMail } from '../../../mail/application/templates/alerts-email.js';
import { alertKey } from '../../domain/alert.js';
import { openAlerts } from '../../domain/open-alerts.js';
import type { AlertsDeps } from '../alerts-deps.js';
import { loadFleet } from './fleet-snapshot.js';

export interface DailyAlertsResult {
  /** Frotas verificadas. */
  fleets: number;
  /** Resumos enviados. */
  emails: number;
  /** Avisos registrados. */
  alerts: number;
}

/**
 * Verificação diária: para cada frota com dono ativo, manda um "Resumo de alertas" só com os marcos ainda
 * não avisados e, se o envio foi aceito, registra os avisos. Falha de uma frota não para as outras.
 */
export class RunDailyAlerts {
  constructor(private readonly deps: AlertsDeps) {}

  async execute(): Promise<DailyAlertsResult> {
    const now = this.deps.clock.now();
    const result: DailyAlertsResult = { fleets: 0, emails: 0, alerts: 0 };

    for (const owner of await this.deps.owners.listActiveOwners()) {
      result.fleets++;
      try {
        const open = openAlerts(await loadFleet(this.deps, owner.fleetId), now);
        if (!open.length) continue;
        const sent = await this.deps.alertLogs.sentKeys(owner.fleetId, open.map(alertKey));
        const fresh = open.filter((a) => !sent.has(alertKey(a)));
        if (!fresh.length) continue;

        const delivered = await this.deps.mail.send(
          alertsSummaryMail({
            to: owner.email,
            name: owner.name,
            fleetName: owner.fleetName,
            alerts: fresh,
            link: `${this.deps.appUrl}/painel`,
          }),
        );
        if (delivered === false) {
          this.deps.log.warn(`Resumo da frota ${owner.fleetId} não enviado; tenta de novo amanhã`);
          continue;
        }
        await this.deps.alertLogs.record(owner.fleetId, fresh, now);
        result.emails++;
        result.alerts += fresh.length;
      } catch (error) {
        this.deps.log.warn(
          `Falha ao verificar a frota ${owner.fleetId}: ${(error as Error).message}`,
        );
      }
    }
    return result;
  }
}
