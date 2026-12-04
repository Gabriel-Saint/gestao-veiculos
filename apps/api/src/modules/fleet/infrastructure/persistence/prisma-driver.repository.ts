import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { DriverRepository } from '../../application/ports/driver-repository.js';
import { Driver } from '../../domain/driver.js';
import { FleetErrors } from '../../domain/errors.js';

const include = { user: true, assignments: { select: { vehicleId: true } } } as const;

type Row = {
  id: string;
  userId: string;
  fleetId: string;
  cnhNumber: string;
  cnhDue: Date;
  user: { name: string; email: string; status: 'PENDING' | 'ACTIVE' };
  assignments: { vehicleId: string }[];
};

/** P2002 vira o erro de domínio do índice violado: CNH na frota ou e-mail no sistema. */
function uniqueViolation(e: unknown): Error | null {
  if (typeof e !== 'object' || e === null || (e as { code?: string }).code !== 'P2002') return null;
  const detail = `${JSON.stringify((e as { meta?: unknown }).meta ?? {})} ${(e as Error).message}`;
  return /cnh/i.test(detail) ? FleetErrors.cnhTaken() : FleetErrors.emailTaken();
}

@Injectable()
export class PrismaDriverRepository implements DriverRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(fleetId: string) {
    const rows = await this.prisma.driver.findMany({
      where: { fleetId },
      include,
      orderBy: { user: { name: 'asc' } },
    });
    return rows.map(toDomain);
  }

  async findById(fleetId: string, id: string) {
    const row = await this.prisma.driver.findFirst({ where: { id, fleetId }, include });
    return row ? toDomain(row) : null;
  }

  async findByUserId(fleetId: string, userId: string) {
    const row = await this.prisma.driver.findFirst({ where: { userId, fleetId }, include });
    return row ? toDomain(row) : null;
  }

  async create(driver: Driver) {
    try {
      await this.prisma.$transaction([
        this.prisma.user.create({
          data: {
            id: driver.userId,
            name: driver.name,
            email: driver.email,
            role: 'DRIVER',
            status: 'PENDING',
            fleetId: driver.fleetId,
          },
        }),
        this.prisma.driver.create({
          data: {
            id: driver.id,
            userId: driver.userId,
            fleetId: driver.fleetId,
            cnhNumber: driver.cnhNumber,
            cnhDue: new Date(`${driver.cnhDue}T00:00:00Z`),
          },
        }),
        this.prisma.vehicleDriver.createMany({ data: assignments(driver) }),
      ]);
    } catch (e) {
      throw uniqueViolation(e) ?? e;
    }
  }

  async update(driver: Driver) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.driver.updateMany({
          where: { id: driver.id, fleetId: driver.fleetId },
          data: { cnhNumber: driver.cnhNumber, cnhDue: new Date(`${driver.cnhDue}T00:00:00Z`) },
        });
        if (count === 0) throw FleetErrors.driverNotFound();
        await tx.user.update({ where: { id: driver.userId }, data: { name: driver.name } });
        await tx.vehicleDriver.deleteMany({ where: { driverId: driver.id } });
        await tx.vehicleDriver.createMany({ data: assignments(driver) });
      });
    } catch (e) {
      throw uniqueViolation(e) ?? e;
    }
  }

  async delete(fleetId: string, id: string) {
    const row = await this.prisma.driver.findFirst({ where: { id, fleetId } });
    if (!row) return false;
    // apagar a conta leva perfil, atribuições, convites e sessões (cascade); leituras ficam sem autor
    const { count } = await this.prisma.user.deleteMany({
      where: { id: row.userId, fleetId, role: 'DRIVER' },
    });
    return count > 0;
  }
}

function assignments(driver: Driver) {
  return driver.vehicleIds.map((vehicleId) => ({
    id: randomUUID(),
    vehicleId,
    driverId: driver.id,
  }));
}

function toDomain(row: Row): Driver {
  return Driver.restore({
    id: row.id,
    userId: row.userId,
    fleetId: row.fleetId,
    name: row.user.name,
    email: row.user.email,
    status: row.user.status,
    cnhNumber: row.cnhNumber,
    cnhDue: row.cnhDue.toISOString().slice(0, 10),
    vehicleIds: row.assignments.map((a) => a.vehicleId),
  });
}
