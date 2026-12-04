import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { AlertLogRepository } from '../../application/ports/alert-log-repository.js';
import { type Alert, type AlertKind, alertKey } from '../../domain/alert.js';

@Injectable()
export class PrismaAlertLogRepository implements AlertLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async sentKeys(fleetId: string, keys: string[]) {
    if (!keys.length) return new Set<string>();
    const targets = [...new Set(keys.map((k) => k.split('|')[1]))];
    const rows = await this.prisma.alertLog.findMany({
      where: { fleetId, targetId: { in: targets } },
      select: { kind: true, targetId: true, milestone: true },
    });
    const wanted = new Set(keys);
    return new Set(rows.map((r) => alertKey(r)).filter((k) => wanted.has(k)));
  }

  async record(fleetId: string, alerts: Alert[], sentAt: Date) {
    // unique (kind, target_id, milestone): uma corrida entre duas verificações não duplica
    await this.prisma.alertLog.createMany({
      data: alerts.map((a) => ({
        id: randomUUID(),
        fleetId,
        kind: a.kind satisfies AlertKind,
        targetId: a.targetId,
        milestone: a.milestone,
        sentAt,
      })),
      skipDuplicates: true,
    });
  }
}
