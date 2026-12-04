import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { DevOnlyGuard } from '../../../../shared/infrastructure/dev-only.guard.js';
import { Public } from '../../../../shared/infrastructure/http/public.decorator.js';
import { RunDailyAlerts } from '../../application/use-cases/run-daily-alerts.js';

/** Roda a verificação diária na hora (só em desenvolvimento). */
@Public()
@Controller('dev')
@UseGuards(DevOnlyGuard)
export class DevAlertsController {
  constructor(private readonly runDailyAlerts: RunDailyAlerts) {}

  @Post('run-alerts')
  @HttpCode(200)
  run() {
    return this.runDailyAlerts.execute();
  }
}
