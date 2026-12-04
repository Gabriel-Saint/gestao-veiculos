import { attentionOf, type DocumentState } from '../domain/document-status.js';
import type { Vehicle } from '../domain/vehicle.js';
import type { ReadingView } from './ports/vehicle-repository.js';

/** Formatos de saída do contrato `contracts/vehicles-api.md`. */
export interface VehicleSummary {
  id: string;
  plate: string;
  plateDisplay: string;
  model: string;
  year: number;
  currentKm: number;
  documents: DocumentState[];
  attention: DocumentState | null;
}

export interface OdometerReadingOut {
  km: number;
  readAt: string;
  author: { id: string; name: string } | null;
}

export interface OdometerPage {
  items: OdometerReadingOut[];
  nextBeforeKm: number | null;
}

export interface VehicleDetail extends VehicleSummary {
  createdAt: string;
  updatedAt: string;
  readings: OdometerPage;
  /** Motoristas atribuídos; só na visão do dono. */
  drivers?: { id: string; name: string }[];
}

export const READINGS_PAGE = 50;

export function toVehicleSummary(vehicle: Vehicle, now: Date): VehicleSummary {
  const documents = vehicle.documents(now);
  return {
    id: vehicle.id,
    plate: vehicle.plate.value,
    plateDisplay: vehicle.plate.display,
    model: vehicle.model,
    year: vehicle.year,
    currentKm: vehicle.currentKm,
    documents,
    attention: attentionOf(documents),
  };
}

export function toVehicleDetail(
  vehicle: Vehicle,
  now: Date,
  readings: OdometerPage,
): VehicleDetail {
  return {
    ...toVehicleSummary(vehicle, now),
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
    readings,
  };
}

/** `views` deve vir com até `limit + 1` itens: o excedente só indica que há próxima página. */
export function toOdometerPage(views: ReadingView[], limit: number): OdometerPage {
  const items = views.slice(0, limit).map((v) => ({
    km: v.km,
    readAt: v.readAt.toISOString(),
    author: v.author,
  }));
  return { items, nextBeforeKm: views.length > limit ? (items.at(-1)?.km ?? null) : null };
}
