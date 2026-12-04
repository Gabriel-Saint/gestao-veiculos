import type { UserRepository } from '../application/ports/user-repository.js';
import type { Fleet } from '../domain/fleet.js';
import { User } from '../domain/user.js';

export class InMemoryUserRepository implements UserRepository {
  readonly users = new Map<string, User>();
  readonly fleets = new Map<string, Fleet>();

  async findById(id: string) {
    const u = this.users.get(id);
    return u ? clone(u) : null;
  }

  async findByEmail(email: string) {
    const u = [...this.users.values()].find((x) => x.email === email);
    return u ? clone(u) : null;
  }

  async save(user: User) {
    this.users.set(user.id, clone(user));
  }

  async createOwnerWithFleet(user: User, fleet: Fleet) {
    if (await this.findByEmail(user.email))
      throw Object.assign(new Error('unique'), { code: 'P2002' });
    this.users.set(user.id, clone(user));
    this.fleets.set(fleet.id, fleet);
  }

  async findFleetName(fleetId: string) {
    return this.fleets.get(fleetId)?.name ?? null;
  }

  async listActiveOwners() {
    return [...this.fleets.values()].flatMap((f) => {
      const u = this.users.get(f.ownerId);
      return u && u.role === 'OWNER' && u.status === 'ACTIVE'
        ? [{ userId: u.id, name: u.name, email: u.email, fleetId: f.id, fleetName: f.name }]
        : [];
    });
  }
}

const clone = (u: User) =>
  User.restore({
    id: u.id,
    name: u.name,
    email: u.email,
    passwordHash: u.passwordHash,
    role: u.role,
    status: u.status,
    fleetId: u.fleetId,
  });
