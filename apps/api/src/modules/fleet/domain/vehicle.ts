import { isIsoDate, localDate, yearOf } from '../../../shared/domain/local-date.js';
import {
  DOCUMENT_TYPES,
  type DocumentState,
  type DocumentType,
  documentStatus,
} from './document-status.js';
import { FleetErrors } from './errors.js';
import type { OdometerReading } from './odometer-reading.js';
import { Plate } from './plate.js';

export const MIN_YEAR = 1950;
export const MAX_KM = 9_999_999;
const MIN_DUE = '2000-01-01';
const MAX_DUE = '2100-12-31';

export interface VehicleDocuments {
  licensingDue: string | null;
  ipvaDue: string | null;
  insuranceDue: string | null;
}

export interface VehicleProps extends VehicleDocuments {
  id: string;
  fleetId: string;
  plate: Plate;
  model: string;
  year: number;
  currentKm: number;
  createdAt: Date;
  updatedAt: Date;
}

export type VehicleChanges = Partial<
  { plate: string; model: string; year: number } & VehicleDocuments
>;

const DUE_FIELD: Record<DocumentType, keyof VehicleDocuments> = {
  LICENSING: 'licensingDue',
  IPVA: 'ipvaDue',
  INSURANCE: 'insuranceDue',
};

export class Vehicle {
  private constructor(private props: VehicleProps) {}

  /** Cadastra o veículo e devolve junto a leitura inicial do hodômetro (autor = quem cadastrou). */
  static register(input: {
    id: string;
    readingId: string;
    fleetId: string;
    plate: string;
    model: string;
    year: number;
    km: number;
    documents?: Partial<VehicleDocuments>;
    authorId: string;
    now: Date;
  }): { vehicle: Vehicle; reading: OdometerReading } {
    const km = Vehicle.validKm(input.km);
    const vehicle = new Vehicle({
      id: input.id,
      fleetId: input.fleetId,
      plate: Plate.create(input.plate),
      model: Vehicle.validModel(input.model),
      year: Vehicle.validYear(input.year, input.now),
      currentKm: km,
      licensingDue: Vehicle.validDue(input.documents?.licensingDue ?? null),
      ipvaDue: Vehicle.validDue(input.documents?.ipvaDue ?? null),
      insuranceDue: Vehicle.validDue(input.documents?.insuranceDue ?? null),
      createdAt: input.now,
      updatedAt: input.now,
    });
    const reading: OdometerReading = {
      id: input.readingId,
      vehicleId: input.id,
      km,
      readBy: input.authorId,
      readAt: input.now,
    };
    return { vehicle, reading };
  }

  static restore(props: VehicleProps): Vehicle {
    return new Vehicle({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get fleetId() {
    return this.props.fleetId;
  }
  get plate() {
    return this.props.plate;
  }
  get model() {
    return this.props.model;
  }
  get year() {
    return this.props.year;
  }
  get currentKm() {
    return this.props.currentKm;
  }
  get licensingDue() {
    return this.props.licensingDue;
  }
  get ipvaDue() {
    return this.props.ipvaDue;
  }
  get insuranceDue() {
    return this.props.insuranceDue;
  }
  get createdAt() {
    return this.props.createdAt;
  }
  get updatedAt() {
    return this.props.updatedAt;
  }

  /** Estado dos três documentos, sempre na ordem licenciamento, IPVA, seguro. */
  documents(now: Date): DocumentState[] {
    const today = localDate(now);
    return DOCUMENT_TYPES.map((type) => documentStatus(type, this.props[DUE_FIELD[type]], today));
  }

  /** Aplica a edição. A quilometragem não muda aqui: só por leitura. */
  update(changes: VehicleChanges, now: Date): void {
    const next = { ...this.props };
    if (changes.plate !== undefined) next.plate = Plate.create(changes.plate);
    if (changes.model !== undefined) next.model = Vehicle.validModel(changes.model);
    if (changes.year !== undefined) next.year = Vehicle.validYear(changes.year, now);
    for (const field of Object.values(DUE_FIELD)) {
      if (changes[field] !== undefined) next[field] = Vehicle.validDue(changes[field]);
    }
    next.updatedAt = now;
    this.props = next;
  }

  /** Nova leitura, estritamente maior que a atual. */
  recordReading(km: number, authorId: string, now: Date, id: string): OdometerReading {
    const valid = Vehicle.validKm(km);
    if (valid <= this.props.currentKm) throw FleetErrors.kmNotIncreasing(this.props.currentKm);
    this.props.currentKm = valid;
    this.props.updatedAt = now;
    return { id, vehicleId: this.props.id, km: valid, readBy: authorId, readAt: now };
  }

  static maxYear(now: Date): number {
    return yearOf(localDate(now)) + 1;
  }

  private static validModel(raw: string): string {
    const model = raw.trim();
    if (model.length < 1 || model.length > 100) throw FleetErrors.invalidModel();
    return model;
  }

  private static validYear(year: number, now: Date): number {
    const max = Vehicle.maxYear(now);
    if (!Number.isInteger(year) || year < MIN_YEAR || year > max) {
      throw FleetErrors.invalidYear(max);
    }
    return year;
  }

  private static validKm(km: number): number {
    if (!Number.isInteger(km) || km < 0 || km > MAX_KM) throw FleetErrors.invalidKm();
    return km;
  }

  private static validDue(due: string | null): string | null {
    if (due === null) return null;
    if (!isIsoDate(due) || due < MIN_DUE || due > MAX_DUE) throw FleetErrors.invalidDueDate();
    return due;
  }
}
