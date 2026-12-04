import type { Fleet } from '../../domain/fleet.js';
import type { User } from '../../domain/user.js';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<void>;
  /** Cria o dono e a frota dele de forma atômica. */
  createOwnerWithFleet(user: User, fleet: Fleet): Promise<void>;
  findFleetName(fleetId: string): Promise<string | null>;
}

export const USER_REPOSITORY = Symbol('UserRepository');
