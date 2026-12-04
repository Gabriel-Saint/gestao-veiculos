import { isIsoDate, localDate } from '../../../shared/domain/local-date.js';
import { FleetErrors } from './errors.js';

export type MaintenanceType = 'OIL_CHANGE' | 'TIRES' | 'REVIEW';
export type MaintenanceStatus = 'OK' | 'DUE_SOON' | 'OVERDUE';

export const MAINTENANCE_TYPES: readonly MaintenanceType[] = ['OIL_CHANGE', 'TIRES', 'REVIEW'];
export const MAINTENANCE_NAMES: Record<MaintenanceType, string> = {
  OIL_CHANGE: 'Troca de óleo',
  TIRES: 'Pneus',
  REVIEW: 'Revisão',
};

/** Alerta quando faltam esta quantidade de km ou menos. */
export const DUE_SOON_KM = 500;
const MIN_INTERVAL = 500;
const MAX_INTERVAL = 200_000;
const MIN_DATE = '2000-01-01';

export interface MaintenancePlanProps {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt: string;
}

export interface MaintenanceState {
  nextKm: number;
  /** Negativo = passou da próxima. */
  remainingKm: number;
  status: MaintenanceStatus;
}

/** O que o plano precisa saber do veículo. */
interface VehicleKm {
  id: string;
  currentKm: number;
}

/** Plano de manutenção por km: próxima = última + intervalo. */
export class MaintenancePlan {
  private constructor(private props: MaintenancePlanProps) {}

  static create(
    input: {
      id: string;
      type: MaintenanceType;
      intervalKm: number;
      lastDoneKm: number;
      lastDoneAt?: string;
    },
    vehicle: VehicleKm,
    now: Date,
  ): MaintenancePlan {
    return new MaintenancePlan({
      id: input.id,
      vehicleId: vehicle.id,
      type: input.type,
      intervalKm: MaintenancePlan.validInterval(input.intervalKm),
      lastDoneKm: MaintenancePlan.validDoneKm(input.lastDoneKm, 0, vehicle.currentKm),
      lastDoneAt: MaintenancePlan.validDate(input.lastDoneAt, now),
    });
  }

  static restore(props: MaintenancePlanProps): MaintenancePlan {
    return new MaintenancePlan({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get vehicleId() {
    return this.props.vehicleId;
  }
  get type() {
    return this.props.type;
  }
  get name() {
    return MAINTENANCE_NAMES[this.props.type];
  }
  get intervalKm() {
    return this.props.intervalKm;
  }
  get lastDoneKm() {
    return this.props.lastDoneKm;
  }
  get lastDoneAt() {
    return this.props.lastDoneAt;
  }
  get nextKm() {
    return this.props.lastDoneKm + this.props.intervalKm;
  }

  changeInterval(intervalKm: number): void {
    this.props.intervalKm = MaintenancePlan.validInterval(intervalKm);
  }

  /** Registra a execução: km entre a última e o atual do veículo, data até hoje. */
  registerDone(km: number, date: string | undefined, vehicle: VehicleKm, now: Date): void {
    const doneKm = MaintenancePlan.validDoneKm(km, this.props.lastDoneKm, vehicle.currentKm);
    const doneAt = MaintenancePlan.validDate(date, now);
    this.props = { ...this.props, lastDoneKm: doneKm, lastDoneAt: doneAt };
  }

  state(currentKm: number): MaintenanceState {
    const nextKm = this.nextKm;
    const remainingKm = nextKm - currentKm;
    const status: MaintenanceStatus =
      remainingKm < 0 ? 'OVERDUE' : remainingKm <= DUE_SOON_KM ? 'DUE_SOON' : 'OK';
    return { nextKm, remainingKm, status };
  }

  private static validInterval(km: number): number {
    if (!Number.isInteger(km) || km < MIN_INTERVAL || km > MAX_INTERVAL) {
      throw FleetErrors.invalidInterval();
    }
    return km;
  }

  private static validDoneKm(km: number, min: number, max: number): number {
    if (!Number.isInteger(km) || km < min || km > max) throw FleetErrors.invalidDoneKm(min, max);
    return km;
  }

  private static validDate(date: string | undefined, now: Date): string {
    const today = localDate(now);
    if (date === undefined) return today;
    if (!isIsoDate(date) || date < MIN_DATE || date > today) throw FleetErrors.invalidDoneDate();
    return date;
  }
}
