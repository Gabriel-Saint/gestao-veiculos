import type { Driver } from '../domain/driver.js';
import type { DueState } from '../domain/due-status.js';
import type { Vehicle } from '../domain/vehicle.js';

/** Formato `DriverView` de `contracts/drivers-api.md`. */
export interface DriverView {
  id: string;
  name: string;
  email: string;
  status: 'PENDING' | 'ACTIVE';
  cnh: { number: string } & DueState;
  vehicles: { id: string; plate: string; plateDisplay: string; model: string }[];
}

/** `fleetVehicles`: veículos da frota; só os atribuídos entram, ordenados por placa. */
export function toDriverView(driver: Driver, fleetVehicles: Vehicle[], now: Date): DriverView {
  const assigned = new Set(driver.vehicleIds);
  return {
    id: driver.id,
    name: driver.name,
    email: driver.email,
    status: driver.status,
    cnh: { number: driver.cnhNumber, ...driver.cnhState(now) },
    vehicles: fleetVehicles
      .filter((v) => assigned.has(v.id))
      .sort((a, b) => a.plate.value.localeCompare(b.plate.value))
      .map((v) => ({
        id: v.id,
        plate: v.plate.value,
        plateDisplay: v.plate.display,
        model: v.model,
      })),
  };
}
