import type { MaintenancePlanRepository } from '../application/ports/maintenance-plan-repository.js';
import { FleetErrors } from '../domain/errors.js';
import { MaintenancePlan } from '../domain/maintenance-plan.js';
import type { InMemoryVehicleRepository } from './in-memory-vehicle.repository.js';

/** Planos em memória; a frota vem do veículo, e excluir o veículo leva os planos (cascade). */
export class InMemoryMaintenancePlanRepository implements MaintenancePlanRepository {
  readonly plans = new Map<string, MaintenancePlan>();

  constructor(private readonly vehicles: InMemoryVehicleRepository) {}

  private inFleet(fleetId: string, plan: MaintenancePlan) {
    return this.vehicles.vehicles.get(plan.vehicleId)?.fleetId === fleetId;
  }

  private all() {
    // veículo excluído = planos excluídos
    return [...this.plans.values()].filter((p) => this.vehicles.vehicles.has(p.vehicleId));
  }

  async listByVehicle(fleetId: string, vehicleId: string) {
    return this.all()
      .filter((p) => p.vehicleId === vehicleId && this.inFleet(fleetId, p))
      .map(clone);
  }

  async listByFleet(fleetId: string) {
    return this.all()
      .filter((p) => this.inFleet(fleetId, p))
      .map(clone);
  }

  async findById(fleetId: string, id: string) {
    const p = this.plans.get(id);
    return p && this.vehicles.vehicles.has(p.vehicleId) && this.inFleet(fleetId, p)
      ? clone(p)
      : null;
  }

  async create(plan: MaintenancePlan) {
    if (this.all().some((p) => p.vehicleId === plan.vehicleId && p.type === plan.type)) {
      throw FleetErrors.planTypeTaken(plan.name);
    }
    this.plans.set(plan.id, clone(plan));
  }

  async update(plan: MaintenancePlan) {
    if (!this.plans.has(plan.id)) throw FleetErrors.planNotFound();
    this.plans.set(plan.id, clone(plan));
  }

  async delete(fleetId: string, id: string) {
    const p = this.plans.get(id);
    if (!p || !this.inFleet(fleetId, p)) return false;
    return this.plans.delete(id);
  }
}

function clone(p: MaintenancePlan) {
  return MaintenancePlan.restore({
    id: p.id,
    vehicleId: p.vehicleId,
    type: p.type,
    intervalKm: p.intervalKm,
    lastDoneKm: p.lastDoneKm,
    lastDoneAt: p.lastDoneAt,
  });
}
