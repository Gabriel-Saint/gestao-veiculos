import type { ReadingView, VehicleRepository } from '../application/ports/vehicle-repository.js';
import { FleetErrors } from '../domain/errors.js';
import type { OdometerReading } from '../domain/odometer-reading.js';
import { Plate } from '../domain/plate.js';
import { Vehicle } from '../domain/vehicle.js';

/** Repositório em memória que reproduz as garantias do banco (placa única, km crescente). */
export class InMemoryVehicleRepository implements VehicleRepository {
  readonly vehicles = new Map<string, Vehicle>();
  readonly readings: OdometerReading[] = [];
  /** Nomes dos autores, como o join com `users` faria. */
  readonly userNames = new Map<string, string>();

  /** `nameOf` resolve autores fora do mapa (ex.: o repositório de usuários do app de teste). */
  constructor(private readonly nameOf?: (userId: string) => string | undefined) {}

  /** Atribuições `vehicleId → userIds` de motoristas, como o join com `vehicle_drivers` faria. */
  assignedUsers: (vehicleId: string) => string[] = () => [];

  async list(fleetId: string, assignedTo?: string) {
    return [...this.vehicles.values()]
      .filter((v) => v.fleetId === fleetId && this.visible(v.id, assignedTo))
      .sort((a, b) => a.plate.value.localeCompare(b.plate.value))
      .map((v) => clone(v));
  }

  async findById(fleetId: string, id: string, assignedTo?: string) {
    const v = this.vehicles.get(id);
    return v && v.fleetId === fleetId && this.visible(id, assignedTo) ? clone(v) : null;
  }

  private visible(vehicleId: string, assignedTo?: string) {
    return assignedTo === undefined || this.assignedUsers(vehicleId).includes(assignedTo);
  }

  async existsPlate(fleetId: string, plate: string, exceptId?: string) {
    return [...this.vehicles.values()].some(
      (v) => v.fleetId === fleetId && v.plate.value === plate && v.id !== exceptId,
    );
  }

  async create(vehicle: Vehicle, firstReading: OdometerReading) {
    if (await this.existsPlate(vehicle.fleetId, vehicle.plate.value))
      throw FleetErrors.plateTaken();
    this.vehicles.set(vehicle.id, clone(vehicle));
    this.readings.push({ ...firstReading });
  }

  async update(vehicle: Vehicle) {
    if (await this.existsPlate(vehicle.fleetId, vehicle.plate.value, vehicle.id)) {
      throw FleetErrors.plateTaken();
    }
    const stored = this.vehicles.get(vehicle.id);
    if (!stored || stored.fleetId !== vehicle.fleetId) throw FleetErrors.vehicleNotFound();
    // o km só muda por leitura: preserva o gravado
    this.vehicles.set(vehicle.id, clone(vehicle, stored.currentKm));
  }

  async delete(fleetId: string, id: string) {
    const v = this.vehicles.get(id);
    if (!v || v.fleetId !== fleetId) return false;
    this.vehicles.delete(id);
    for (let i = this.readings.length - 1; i >= 0; i--) {
      if (this.readings[i].vehicleId === id) this.readings.splice(i, 1);
    }
    return true;
  }

  async recordReading(fleetId: string, reading: OdometerReading) {
    const v = this.vehicles.get(reading.vehicleId);
    if (!v || v.fleetId !== fleetId) throw FleetErrors.vehicleNotFound();
    // mesma condição do UPDATE ... WHERE current_km < :km do adaptador real
    if (v.currentKm >= reading.km) throw FleetErrors.kmNotIncreasing(v.currentKm);
    this.vehicles.set(v.id, clone(v, reading.km));
    this.readings.push({ ...reading });
  }

  async listReadings(
    fleetId: string,
    vehicleId: string,
    page: { beforeKm?: number; limit: number },
  ): Promise<ReadingView[]> {
    const v = this.vehicles.get(vehicleId);
    if (!v || v.fleetId !== fleetId) return [];
    return this.readings
      .filter(
        (r) => r.vehicleId === vehicleId && (page.beforeKm === undefined || r.km < page.beforeKm),
      )
      .sort((a, b) => b.km - a.km)
      .slice(0, page.limit)
      .map((r) => ({
        km: r.km,
        readAt: r.readAt,
        author: r.readBy
          ? { id: r.readBy, name: this.userNames.get(r.readBy) ?? this.nameOf?.(r.readBy) ?? '' }
          : null,
      }));
  }
}

function clone(v: Vehicle, currentKm = v.currentKm): Vehicle {
  return Vehicle.restore({
    id: v.id,
    fleetId: v.fleetId,
    plate: Plate.create(v.plate.value),
    model: v.model,
    year: v.year,
    currentKm,
    licensingDue: v.licensingDue,
    ipvaDue: v.ipvaDue,
    insuranceDue: v.insuranceDue,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  });
}
