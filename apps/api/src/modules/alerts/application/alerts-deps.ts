import type { Clock } from '../../../shared/application/ports/clock.js';
import type { DriverRepository } from '../../fleet/application/ports/driver-repository.js';
import type { MaintenancePlanRepository } from '../../fleet/application/ports/maintenance-plan-repository.js';
import type { VehicleRepository } from '../../fleet/application/ports/vehicle-repository.js';
import type { UserRepository } from '../../identity/application/ports/user-repository.js';
import type { MailSender } from '../../mail/application/ports/mail-sender.js';
import type { AlertLogRepository } from './ports/alert-log-repository.js';

/** Portas que os casos de uso de alertas podem pedir. */
export interface AlertsDeps {
  vehicles: VehicleRepository;
  drivers: DriverRepository;
  plans: MaintenancePlanRepository;
  owners: Pick<UserRepository, 'listActiveOwners'>;
  alertLogs: AlertLogRepository;
  mail: MailSender;
  clock: Clock;
  /** Falha de uma frota vira aviso no log e não para as outras. */
  log: { warn(message: string): void };
  /** Endereço do front, para o link "Abrir painel". */
  appUrl: string;
}

export const ALERTS_DEPS = Symbol('AlertsDeps');
