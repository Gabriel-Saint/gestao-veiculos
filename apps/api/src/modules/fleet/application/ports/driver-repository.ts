import type { Driver } from '../../domain/driver.js';

/**
 * Motoristas da frota (conta + perfil + veículos atribuídos). Todos os métodos recebem a frota de quem
 * chama. Erros garantidos pelo adaptador sob concorrência: `EMAIL_TAKEN` e `CNH_TAKEN`.
 */
export interface DriverRepository {
  /** Motoristas da frota, ordenados por nome. */
  list(fleetId: string): Promise<Driver[]>;
  findById(fleetId: string, id: string): Promise<Driver | null>;
  findByUserId(fleetId: string, userId: string): Promise<Driver | null>;
  /** Cria a conta (DRIVER, PENDING, sem senha), o perfil e as atribuições de uma vez. */
  create(driver: Driver): Promise<void>;
  /** Grava nome, CNH e troca o conjunto de veículos de uma vez. */
  update(driver: Driver): Promise<void>;
  /** Apaga a conta do motorista (perfil, atribuições, convites e sessões vão junto). */
  delete(fleetId: string, id: string): Promise<boolean>;
}

export const DRIVER_REPOSITORY = Symbol('DriverRepository');
