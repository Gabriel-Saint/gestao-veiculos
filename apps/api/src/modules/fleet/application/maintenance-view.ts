import type {
  MaintenancePlan,
  MaintenanceStatus,
  MaintenanceType,
} from '../domain/maintenance-plan.js';

/** Formato `MaintenancePlanView` de `contracts/maintenance-api.md`. */
export interface MaintenancePlanView {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt: string;
  nextKm: number;
  remainingKm: number;
  status: MaintenanceStatus;
}

export function toPlanView(plan: MaintenancePlan, currentKm: number): MaintenancePlanView {
  return {
    id: plan.id,
    vehicleId: plan.vehicleId,
    type: plan.type,
    intervalKm: plan.intervalKm,
    lastDoneKm: plan.lastDoneKm,
    lastDoneAt: plan.lastDoneAt,
    ...plan.state(currentKm),
  };
}
