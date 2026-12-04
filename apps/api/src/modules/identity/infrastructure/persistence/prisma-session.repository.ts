import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { SessionRepository } from '../../application/ports/session-repository.js';
import { Session } from '../../domain/session.js';

@Injectable()
export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(session: Session) {
    const data = {
      userId: session.userId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
      revokedAt: session.revokedAt,
      replacedById: session.replacedById,
    };
    await this.prisma.refreshToken.upsert({
      where: { id: session.id },
      create: { id: session.id, ...data },
      update: { revokedAt: session.revokedAt, replacedById: session.replacedById },
    });
  }

  async findById(id: string) {
    const row = await this.prisma.refreshToken.findUnique({ where: { id } });
    return row ? Session.restore(row) : null;
  }

  async revokeAllForUser(userId: string, now: Date, exceptId?: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) },
      data: { revokedAt: now },
    });
  }
}
