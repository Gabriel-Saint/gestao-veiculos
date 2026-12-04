import { Injectable } from '@nestjs/common';
import type { Vehicle as VehicleRow } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { ReadingView, VehicleRepository } from '../../application/ports/vehicle-repository.js';
import { FleetErrors } from '../../domain/errors.js';
import type { OdometerReading } from '../../domain/odometer-reading.js';
import { Plate } from '../../domain/plate.js';
import { Vehicle } from '../../domain/vehicle.js';

const isUniqueViolation = (e: unknown) =>
  typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002';

/** Filtro dos veículos atribuídos ao usuário motorista (sem filtro para o dono). */
const assigned = (userId?: string) =>
  userId ? { assignments: { some: { driver: { userId } } } } : {};

/** `YYYY-MM-DD` ↔ coluna `DATE` (o Prisma usa meia-noite UTC). */
const toDate = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);
const fromDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

@Injectable()
export class PrismaVehicleRepository implements VehicleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(fleetId: string, assignedTo?: string) {
    const rows = await this.prisma.vehicle.findMany({
      where: { fleetId, ...assigned(assignedTo) },
      orderBy: { plate: 'asc' },
    });
    return rows.map(toDomain);
  }

  async findById(fleetId: string, id: string, assignedTo?: string) {
    const row = await this.prisma.vehicle.findFirst({
      where: { id, fleetId, ...assigned(assignedTo) },
    });
    return row ? toDomain(row) : null;
  }

  async existsPlate(fleetId: string, plate: string, exceptId?: string) {
    const count = await this.prisma.vehicle.count({
      where: { fleetId, plate, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    });
    return count > 0;
  }

  async create(vehicle: Vehicle, firstReading: OdometerReading) {
    try {
      await this.prisma.$transaction([
        this.prisma.vehicle.create({
          data: {
            id: vehicle.id,
            fleetId: vehicle.fleetId,
            ...editable(vehicle),
            currentKm: vehicle.currentKm,
            createdAt: vehicle.createdAt,
          },
        }),
        this.prisma.odometerReading.create({ data: readingData(firstReading) }),
      ]);
    } catch (e) {
      if (isUniqueViolation(e)) throw FleetErrors.plateTaken();
      throw e;
    }
  }

  async update(vehicle: Vehicle) {
    try {
      const { count } = await this.prisma.vehicle.updateMany({
        where: { id: vehicle.id, fleetId: vehicle.fleetId },
        data: editable(vehicle),
      });
      if (count === 0) throw FleetErrors.vehicleNotFound();
    } catch (e) {
      if (isUniqueViolation(e)) throw FleetErrors.plateTaken();
      throw e;
    }
  }

  async delete(fleetId: string, id: string) {
    const { count } = await this.prisma.vehicle.deleteMany({ where: { id, fleetId } });
    return count > 0;
  }

  async recordReading(fleetId: string, reading: OdometerReading) {
    // A condição current_km < km no UPDATE é atômica: leituras simultâneas não saem fora de ordem.
    const updated = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.vehicle.updateMany({
        where: { id: reading.vehicleId, fleetId, currentKm: { lt: reading.km } },
        data: { currentKm: reading.km },
      });
      if (count === 0) return false;
      await tx.odometerReading.create({ data: readingData(reading) });
      return true;
    });
    if (updated) return;
    const current = await this.prisma.vehicle.findFirst({
      where: { id: reading.vehicleId, fleetId },
      select: { currentKm: true },
    });
    if (!current) throw FleetErrors.vehicleNotFound();
    throw FleetErrors.kmNotIncreasing(current.currentKm);
  }

  async listReadings(
    fleetId: string,
    vehicleId: string,
    page: { beforeKm?: number; limit: number },
  ): Promise<ReadingView[]> {
    const rows = await this.prisma.odometerReading.findMany({
      where: {
        vehicleId,
        vehicle: { fleetId },
        ...(page.beforeKm !== undefined ? { km: { lt: page.beforeKm } } : {}),
      },
      orderBy: { km: 'desc' },
      take: page.limit,
      include: { readBy: { select: { id: true, name: true } } },
    });
    return rows.map((r) => ({ km: r.km, readAt: r.readAt, author: r.readBy }));
  }
}

function editable(v: Vehicle) {
  return {
    plate: v.plate.value,
    model: v.model,
    year: v.year,
    licensingDue: toDate(v.licensingDue),
    ipvaDue: toDate(v.ipvaDue),
    insuranceDue: toDate(v.insuranceDue),
  };
}

function readingData(r: OdometerReading) {
  return { id: r.id, vehicleId: r.vehicleId, km: r.km, readById: r.readBy, readAt: r.readAt };
}

function toDomain(row: VehicleRow): Vehicle {
  return Vehicle.restore({
    id: row.id,
    fleetId: row.fleetId,
    plate: Plate.create(row.plate),
    model: row.model,
    year: row.year,
    currentKm: row.currentKm,
    licensingDue: fromDate(row.licensingDue),
    ipvaDue: fromDate(row.ipvaDue),
    insuranceDue: fromDate(row.insuranceDue),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
