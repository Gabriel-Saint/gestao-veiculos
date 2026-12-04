import type { Fleet } from '../../domain/fleet.js';
import type { User } from '../../domain/user.js';

/** Dono ativo com a frota dele (destinatário do resumo de alertas). */
export interface ActiveOwner {
  userId: string;
  name: string;
  email: string;
  fleetId: string;
  fleetName: string;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<void>;
  /** Cria o dono e a frota dele de forma atômica. */
  createOwnerWithFleet(user: User, fleet: Fleet): Promise<void>;
  findFleetName(fleetId: string): Promise<string | null>;
  /** Donos `ACTIVE` que têm frota. */
  listActiveOwners(): Promise<ActiveOwner[]>;
}

export const USER_REPOSITORY = Symbol('UserRepository');
