import type { MaintenancePlan } from '../../domain/maintenance-plan.js';

/**
 * Planos de manutenção dos veículos. Todos os métodos recebem a frota de quem chama: o plano só é
 * visto pelo veículo da frota. Erro garantido pelo adaptador sob concorrência: `PLAN_TYPE_TAKEN`.
 */
export interface MaintenancePlanRepository {
  listByVehicle(fleetId: string, vehicleId: string): Promise<MaintenancePlan[]>;
  /** Todos os planos da frota (para a verificação de alertas). */
  listByFleet(fleetId: string): Promise<MaintenancePlan[]>;
  findById(fleetId: string, id: string): Promise<MaintenancePlan | null>;
  create(plan: MaintenancePlan): Promise<void>;
  /** Grava intervalo e última execução. */
  update(plan: MaintenancePlan): Promise<void>;
  /** Verdadeiro se removeu. */
  delete(fleetId: string, id: string): Promise<boolean>;
}

export const MAINTENANCE_PLAN_REPOSITORY = Symbol('MaintenancePlanRepository');
