import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { RunDailyAlerts } from '../application/use-cases/run-daily-alerts.js';

/** Todo dia às 7h de Brasília. */
@Injectable()
export class DailyAlertsJob {
  private readonly logger = new Logger('Alertas');

  constructor(private readonly runDailyAlerts: RunDailyAlerts) {}

  @Cron('0 7 * * *', { name: 'daily-alerts', timeZone: 'America/Sao_Paulo' })
  async run(): Promise<void> {
    const r = await this.runDailyAlerts.execute();
    this.logger.log(
      `Verificação diária: ${r.fleets} frota(s), ${r.emails} resumo(s), ${r.alerts} aviso(s)`,
    );
  }
}
