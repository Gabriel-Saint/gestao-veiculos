import { donoA, donoB, fleetTestKit } from '../../fleet/testing/fleet-test-kit.js';
import { Fleet } from '../../identity/domain/fleet.js';
import { User } from '../../identity/domain/user.js';
import { InMemoryUserRepository } from '../../identity/testing/in-memory-user.repository.js';
import { FakeMailSender } from '../../mail/infrastructure/fake-mail-sender.js';
import type { AlertsDeps } from '../application/alerts-deps.js';
import { InMemoryAlertLogRepository } from './in-memory-alert-log.repository.js';

/** Frota + donos A (Ana) e B (Bruno) ativos, e-mail falso e registro de avisos em memória. */
export function alertsTestKit(now?: string) {
  const fleet = fleetTestKit(now);
  const owners = new InMemoryUserRepository();
  for (const [actor, name] of [
    [donoA, 'Ana'],
    [donoB, 'Bruno'],
  ] as const) {
    owners.users.set(
      actor.userId,
      User.restore({
        id: actor.userId,
        name,
        email: `${name.toLowerCase()}@exemplo.com`,
        passwordHash: 'x',
        role: 'OWNER',
        status: 'ACTIVE',
        fleetId: actor.fleetId,
      }),
    );
    owners.fleets.set(actor.fleetId, Fleet.forOwner(actor.fleetId, { id: actor.userId, name }));
  }
  const warnings: string[] = [];
  const deps = {
    ...fleet,
    owners,
    alertLogs: new InMemoryAlertLogRepository(),
    mail: new FakeMailSender(),
    appUrl: 'http://localhost:4200',
    log: { warn: (m: string) => void warnings.push(m) },
  } satisfies AlertsDeps;
  return { ...deps, warnings };
}

export type AlertsTestKit = ReturnType<typeof alertsTestKit>;
