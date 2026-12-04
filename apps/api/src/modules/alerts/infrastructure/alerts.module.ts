import { Logger, Module, type Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CLOCK, type Clock } from '../../../shared/application/ports/clock.js';
import type { Env } from '../../../shared/infrastructure/config.js';
import {
  DRIVER_REPOSITORY,
  type DriverRepository,
} from '../../fleet/application/ports/driver-repository.js';
import {
  MAINTENANCE_PLAN_REPOSITORY,
  type MaintenancePlanRepository,
} from '../../fleet/application/ports/maintenance-plan-repository.js';
import {
  VEHICLE_REPOSITORY,
  type VehicleRepository,
} from '../../fleet/application/ports/vehicle-repository.js';
import { FleetModule } from '../../fleet/infrastructure/fleet.module.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../identity/application/ports/user-repository.js';
import { IdentityModule } from '../../identity/infrastructure/identity.module.js';
import { MAIL_SENDER, type MailSender } from '../../mail/application/ports/mail-sender.js';
import { MailModule } from '../../mail/infrastructure/mail.module.js';
import { ALERTS_DEPS, type AlertsDeps } from '../application/alerts-deps.js';
import {
  ALERT_LOG_REPOSITORY,
  type AlertLogRepository,
} from '../application/ports/alert-log-repository.js';
import { ListOpenAlerts } from '../application/use-cases/list-open-alerts.js';
import { RunDailyAlerts } from '../application/use-cases/run-daily-alerts.js';
import { DailyAlertsJob } from './daily-alerts.job.js';
import { AlertsController } from './http/alerts.controller.js';
import { DevAlertsController } from './http/dev-alerts.controller.js';
import { PrismaAlertLogRepository } from './persistence/prisma-alert-log.repository.js';

const depsProvider: Provider = {
  provide: ALERTS_DEPS,
  inject: [
    VEHICLE_REPOSITORY,
    DRIVER_REPOSITORY,
    MAINTENANCE_PLAN_REPOSITORY,
    USER_REPOSITORY,
    ALERT_LOG_REPOSITORY,
    MAIL_SENDER,
    CLOCK,
    ConfigService,
  ],
  useFactory: (
    vehicles: VehicleRepository,
    drivers: DriverRepository,
    plans: MaintenancePlanRepository,
    owners: UserRepository,
    alertLogs: AlertLogRepository,
    mail: MailSender,
    clock: Clock,
    config: ConfigService<Env, true>,
  ): AlertsDeps => ({
    vehicles,
    drivers,
    plans,
    owners,
    alertLogs,
    mail,
    clock,
    appUrl: config.get('APP_URL'),
    log: new Logger('Alertas'),
  }),
};

const useCases = [RunDailyAlerts, ListOpenAlerts];

@Module({
  imports: [FleetModule, IdentityModule, MailModule],
  controllers: [AlertsController, DevAlertsController],
  providers: [
    { provide: ALERT_LOG_REPOSITORY, useClass: PrismaAlertLogRepository },
    depsProvider,
    ...useCases.map((UseCase): Provider => ({
      provide: UseCase,
      inject: [ALERTS_DEPS],
      useFactory: (deps: AlertsDeps) => new UseCase(deps),
    })),
    DailyAlertsJob,
  ],
})
export class AlertsModule {}
