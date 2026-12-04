import type { DocumentType } from '../../fleet/domain/document-status.js';
import type { Driver } from '../../fleet/domain/driver.js';
import type { MaintenancePlan } from '../../fleet/domain/maintenance-plan.js';
import type { Vehicle } from '../../fleet/domain/vehicle.js';
import {
  type Alert,
  compareAlerts,
  documentMilestone,
  dueDetail,
  maintenanceDetail,
} from './alert.js';

export const DOCUMENT_NAMES: Record<DocumentType, string> = {
  LICENSING: 'Licenciamento',
  IPVA: 'IPVA',
  INSURANCE: 'Seguro',
};

/** Retrato da frota que a verificação lê. */
export interface FleetSnapshot {
  vehicles: Vehicle[];
  drivers: Driver[];
  plans: MaintenancePlan[];
}

/** Alertas abertos agora: documentos e CNH em até 30 dias ou vencidos; manutenções próximas ou atrasadas. */
export function openAlerts({ vehicles, drivers, plans }: FleetSnapshot, now: Date): Alert[] {
  const alerts: Alert[] = [];

  for (const v of vehicles) {
    for (const d of v.documents(now)) {
      if (d.dueDate === null || d.days === null) continue;
      const milestone = documentMilestone(d.days);
      if (!milestone) continue;
      alerts.push({
        kind: 'DOCUMENT',
        targetId: `${v.id}:${d.type}`,
        milestone: `${milestone}@${d.dueDate}`,
        severity: d.days < 0 ? 'OVERDUE' : 'DUE_SOON',
        title: `${DOCUMENT_NAMES[d.type]} · ${v.plate.display}`,
        detail: dueDetail(d.days, d.dueDate),
        link: `/veiculos/${v.id}`,
        urgency: d.days,
      });
    }
  }

  for (const driver of drivers) {
    const cnh = driver.cnhState(now);
    const milestone = documentMilestone(cnh.days);
    if (!milestone) continue;
    alerts.push({
      kind: 'CNH',
      targetId: driver.id,
      milestone: `${milestone}@${cnh.dueDate}`,
      severity: cnh.days < 0 ? 'OVERDUE' : 'DUE_SOON',
      title: `CNH · ${driver.name}`,
      detail: dueDetail(cnh.days, cnh.dueDate),
      link: `/motoristas/${driver.id}/editar`,
      urgency: cnh.days,
    });
  }

  const byId = new Map(vehicles.map((v) => [v.id, v]));
  for (const plan of plans) {
    const vehicle = byId.get(plan.vehicleId);
    if (!vehicle) continue;
    const state = plan.state(vehicle.currentKm);
    if (state.status === 'OK') continue;
    const late = state.status === 'OVERDUE';
    alerts.push({
      kind: 'MAINTENANCE',
      targetId: plan.id,
      milestone: `${late ? 'LATE' : 'SOON'}@${state.nextKm}`,
      severity: late ? 'OVERDUE' : 'DUE_SOON',
      title: `${plan.name} · ${vehicle.plate.display}`,
      detail: maintenanceDetail(state.remainingKm, state.nextKm),
      link: `/veiculos/${vehicle.id}`,
      urgency: state.remainingKm,
    });
  }

  return alerts.sort(compareAlerts);
}
