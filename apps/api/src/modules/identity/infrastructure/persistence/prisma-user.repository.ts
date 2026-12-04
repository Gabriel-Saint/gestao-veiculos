import { Injectable } from '@nestjs/common';
import type { User as UserRow } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { UserRepository } from '../../application/ports/user-repository.js';
import type { Fleet } from '../../domain/fleet.js';
import { User } from '../../domain/user.js';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByEmail(email: string) {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toDomain(row) : null;
  }

  async save(user: User) {
    await this.prisma.user.update({
      where: { id: user.id },
      data: { name: user.name, passwordHash: user.passwordHash, status: user.status },
    });
  }

  async createOwnerWithFleet(user: User, fleet: Fleet) {
    // users.fleet_id e fleets.owner_id apontam um para o outro: cria sem frota, cria a frota e liga.
    await this.prisma.$transaction([
      this.prisma.user.create({
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
          role: user.role,
          status: user.status,
        },
      }),
      this.prisma.fleet.create({
        data: { id: fleet.id, name: fleet.name, ownerId: fleet.ownerId },
      }),
      this.prisma.user.update({ where: { id: user.id }, data: { fleetId: fleet.id } }),
    ]);
  }

  async findFleetName(fleetId: string) {
    const fleet = await this.prisma.fleet.findUnique({
      where: { id: fleetId },
      select: { name: true },
    });
    return fleet?.name ?? null;
  }

  async listActiveOwners() {
    const rows = await this.prisma.user.findMany({
      where: { role: 'OWNER', status: 'ACTIVE', ownedFleet: { isNot: null } },
      select: {
        id: true,
        name: true,
        email: true,
        ownedFleet: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return rows.flatMap((r) =>
      r.ownedFleet
        ? [
            {
              userId: r.id,
              name: r.name,
              email: r.email,
              fleetId: r.ownedFleet.id,
              fleetName: r.ownedFleet.name,
            },
          ]
        : [],
    );
  }
}

function toDomain(row: UserRow): User {
  return User.restore({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    status: row.status,
    fleetId: row.fleetId,
  });
}
