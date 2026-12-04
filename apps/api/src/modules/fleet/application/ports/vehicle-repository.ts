import type { OdometerReading } from '../../domain/odometer-reading.js';
import type { Vehicle } from '../../domain/vehicle.js';

/** Leitura já com o nome do autor, para exibição. */
export interface ReadingView {
  km: number;
  readAt: Date;
  author: { id: string; name: string } | null;
}

/**
 * Todos os métodos recebem a frota de quem chama: nenhum acesso cruza frotas (constituição III).
 * Erros de domínio que o adaptador garante sob concorrência: `PLATE_TAKEN` e `KM_NOT_INCREASING`.
 */
export interface VehicleRepository {
  /** Veículos da frota, ordenados por placa; com `assignedTo`, só os atribuídos a esse usuário motorista. */
  list(fleetId: string, assignedTo?: string): Promise<Vehicle[]>;
  findById(fleetId: string, id: string, assignedTo?: string): Promise<Vehicle | null>;
  existsPlate(fleetId: string, plate: string, exceptId?: string): Promise<boolean>;
  /** Grava o veículo e a leitura inicial juntos. */
  create(vehicle: Vehicle, firstReading: OdometerReading): Promise<void>;
  update(vehicle: Vehicle): Promise<void>;
  /** Verdadeiro se removeu. As leituras vão junto. */
  delete(fleetId: string, id: string): Promise<boolean>;
  /** Grava a leitura só se `km` ainda for maior que o atual; senão lança `KM_NOT_INCREASING`. */
  recordReading(fleetId: string, reading: OdometerReading): Promise<void>;
  /** Leituras em km decrescente, só as com km < `beforeKm` quando informado. */
  listReadings(
    fleetId: string,
    vehicleId: string,
    page: { beforeKm?: number; limit: number },
  ): Promise<ReadingView[]>;
}

export const VEHICLE_REPOSITORY = Symbol('VehicleRepository');
