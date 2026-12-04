import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { AuthTokenRepository } from '../../application/ports/auth-token-repository.js';
import { AuthToken, type AuthTokenType } from '../../domain/auth-token.js';

@Injectable()
export class PrismaAuthTokenRepository implements AuthTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(token: AuthToken) {
    const data = {
      userId: token.userId,
      type: token.type,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
      usedAt: token.usedAt,
    };
    await this.prisma.authToken.upsert({
      where: { id: token.id },
      create: { id: token.id, ...data },
      update: { usedAt: token.usedAt },
    });
  }

  async findByHash(tokenHash: string) {
    const row = await this.prisma.authToken.findUnique({ where: { tokenHash } });
    return row ? AuthToken.restore(row) : null;
  }

  async invalidateActive(userId: string, type: AuthTokenType, now: Date) {
    await this.prisma.authToken.updateMany({
      where: { userId, type, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
  }
}
