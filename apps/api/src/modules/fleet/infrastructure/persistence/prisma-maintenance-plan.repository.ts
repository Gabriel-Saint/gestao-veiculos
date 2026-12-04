import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma.service.js';
import type { MaintenancePlanRepository } from '../../application/ports/maintenance-plan-repository.js';
import { FleetErrors } from '../../domain/errors.js';
import { MAINTENANCE_NAMES, MaintenancePlan } from '../../domain/maintenance-plan.js';

type Row = {
  id: string;
  vehicleId: string;
  type: 'OIL_CHANGE' | 'TIRES' | 'REVIEW';
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt: Date;
};

const toDate = (d: string) => new Date(`${d}T00:00:00Z`);
const isUniqueViolation = (e: unknown) =>
  typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002';

/** A frota vem do veículo: todo acesso filtra por `vehicle.fleetId`. */
@Injectable()
export class PrismaMaintenancePlanRepository implements MaintenancePlanRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByVehicle(fleetId: string, vehicleId: string) {
    const rows = await this.prisma.maintenancePlan.findMany({
      where: { vehicleId, vehicle: { fleetId } },
    });
    return rows.map(toDomain);
  }

  async listByFleet(fleetId: string) {
    const rows = await this.prisma.maintenancePlan.findMany({ where: { vehicle: { fleetId } } });
    return rows.map(toDomain);
  }

  async findById(fleetId: string, id: string) {
    const row = await this.prisma.maintenancePlan.findFirst({
      where: { id, vehicle: { fleetId } },
    });
    return row ? toDomain(row) : null;
  }

  async create(plan: MaintenancePlan) {
    try {
      await this.prisma.maintenancePlan.create({
        data: {
          id: plan.id,
          vehicleId: plan.vehicleId,
          type: plan.type,
          intervalKm: plan.intervalKm,
          lastDoneKm: plan.lastDoneKm,
          lastDoneAt: toDate(plan.lastDoneAt),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw FleetErrors.planTypeTaken(MAINTENANCE_NAMES[plan.type]);
      throw e;
    }
  }

  async update(plan: MaintenancePlan) {
    await this.prisma.maintenancePlan.update({
      where: { id: plan.id },
      data: {
        intervalKm: plan.intervalKm,
        lastDoneKm: plan.lastDoneKm,
        lastDoneAt: toDate(plan.lastDoneAt),
      },
    });
  }

  async delete(fleetId: string, id: string) {
    const { count } = await this.prisma.maintenancePlan.deleteMany({
      where: { id, vehicle: { fleetId } },
    });
    return count > 0;
  }
}

function toDomain(row: Row): MaintenancePlan {
  return MaintenancePlan.restore({
    id: row.id,
    vehicleId: row.vehicleId,
    type: row.type,
    intervalKm: row.intervalKm,
    lastDoneKm: row.lastDoneKm,
    lastDoneAt: row.lastDoneAt.toISOString().slice(0, 10),
  });
}
