import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import { Vehicle, type VehicleDocuments } from '../../domain/vehicle.js';
import type { FleetDeps } from '../fleet-deps.js';
import {
  READINGS_PAGE,
  toOdometerPage,
  toVehicleDetail,
  type VehicleDetail,
} from '../vehicle-view.js';

export type CreateVehicleInput = {
  plate: string;
  model: string;
  year: number;
  currentKm: number;
} & Partial<VehicleDocuments>;

/** Cadastra um veículo na frota de quem chama, com a primeira leitura do hodômetro. */
export class CreateVehicle {
  constructor(private readonly deps: FleetDeps) {}

  async execute(actor: Actor, input: CreateVehicleInput): Promise<VehicleDetail> {
    const now = this.deps.clock.now();
    const { vehicle, reading } = Vehicle.register({
      id: this.deps.ids.next(),
      readingId: this.deps.ids.next(),
      fleetId: actor.fleetId,
      plate: input.plate,
      model: input.model,
      year: input.year,
      km: input.currentKm,
      documents: input,
      authorId: actor.userId,
      now,
    });
    if (await this.deps.vehicles.existsPlate(actor.fleetId, vehicle.plate.value)) {
      throw FleetErrors.plateTaken();
    }
    await this.deps.vehicles.create(vehicle, reading);

    const readings = await this.deps.vehicles.listReadings(actor.fleetId, vehicle.id, {
      limit: READINGS_PAGE + 1,
    });
    return toVehicleDetail(vehicle, now, toOdometerPage(readings, READINGS_PAGE));
  }
}
