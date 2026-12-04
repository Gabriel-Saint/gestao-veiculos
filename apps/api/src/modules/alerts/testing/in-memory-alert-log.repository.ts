import type { AlertLogRepository } from '../application/ports/alert-log-repository.js';
import { type Alert, alertKey } from '../domain/alert.js';

export class InMemoryAlertLogRepository implements AlertLogRepository {
  readonly logs: { fleetId: string; key: string; sentAt: Date }[] = [];

  async sentKeys(fleetId: string, keys: string[]) {
    const wanted = new Set(keys);
    return new Set(
      this.logs.filter((l) => l.fleetId === fleetId && wanted.has(l.key)).map((l) => l.key),
    );
  }

  async record(fleetId: string, alerts: Alert[], sentAt: Date) {
    // unique (kind, target_id, milestone) como no banco
    const existing = new Set(this.logs.map((l) => l.key));
    for (const a of alerts) {
      const key = alertKey(a);
      if (!existing.has(key)) this.logs.push({ fleetId, key, sentAt });
      existing.add(key);
    }
  }
}
