import type { DriverRepository } from '../application/ports/driver-repository.js';
import { Driver, type DriverStatus } from '../domain/driver.js';
import { FleetErrors } from '../domain/errors.js';

/** Contas de usuário vistas pelo repositório (no app de teste, o repositório de usuários em memória). */
export interface DriverAccounts {
  emailTaken(email: string): boolean;
  add(driver: Driver): void;
  rename(userId: string, name: string): void;
  remove(userId: string): void;
  statusOf(userId: string): DriverStatus | undefined;
}

/** Repositório em memória que reproduz as garantias do banco (e-mail único no sistema, CNH única na frota). */
export class InMemoryDriverRepository implements DriverRepository {
  readonly drivers = new Map<string, Driver>();

  /**
   * `emails`: e-mails já usados por outras contas (donos); `userNames` recebe o nome do motorista,
   * como o join com `users` faria para o autor das leituras.
   */
  constructor(
    readonly emails = new Set<string>(),
    private readonly userNames?: Map<string, string>,
    private readonly accounts?: DriverAccounts,
  ) {}

  async list(fleetId: string) {
    return [...this.drivers.values()]
      .filter((d) => d.fleetId === fleetId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((d) => this.read(d));
  }

  async findById(fleetId: string, id: string) {
    const d = this.drivers.get(id);
    return d && d.fleetId === fleetId ? this.read(d) : null;
  }

  async findByUserId(fleetId: string, userId: string) {
    const d = [...this.drivers.values()].find((x) => x.userId === userId && x.fleetId === fleetId);
    return d ? this.read(d) : null;
  }

  /** Cópia com a situação da conta ligada (o aceite do convite acontece na identidade). */
  private read(d: Driver): Driver {
    const status = this.accounts?.statusOf(d.userId) ?? d.status;
    return Driver.restore({ ...props(d), status });
  }

  async create(driver: Driver) {
    if (this.emails.has(driver.email) || this.accounts?.emailTaken(driver.email)) {
      throw FleetErrors.emailTaken();
    }
    this.assertCnhFree(driver);
    this.emails.add(driver.email);
    this.drivers.set(driver.id, clone(driver));
    this.userNames?.set(driver.userId, driver.name);
    this.accounts?.add(driver);
  }

  async update(driver: Driver) {
    const stored = this.drivers.get(driver.id);
    if (!stored || stored.fleetId !== driver.fleetId) throw FleetErrors.driverNotFound();
    this.assertCnhFree(driver);
    this.drivers.set(driver.id, clone(driver));
    this.userNames?.set(driver.userId, driver.name);
    this.accounts?.rename(driver.userId, driver.name);
  }

  async delete(fleetId: string, id: string) {
    const d = this.drivers.get(id);
    if (!d || d.fleetId !== fleetId) return false;
    this.drivers.delete(id);
    this.emails.delete(d.email);
    this.userNames?.delete(d.userId);
    this.accounts?.remove(d.userId);
    return true;
  }

  /** Simula o aceite do convite. */
  activate(userId: string) {
    const d = [...this.drivers.values()].find((x) => x.userId === userId);
    if (d) this.drivers.set(d.id, Driver.restore({ ...props(d), status: 'ACTIVE' }));
  }

  /** userIds dos motoristas atribuídos ao veículo. */
  assignedUsers(vehicleId: string): string[] {
    return [...this.drivers.values()]
      .filter((d) => d.vehicleIds.includes(vehicleId))
      .map((d) => d.userId);
  }

  private assertCnhFree(driver: Driver) {
    const taken = [...this.drivers.values()].some(
      (d) => d.fleetId === driver.fleetId && d.cnhNumber === driver.cnhNumber && d.id !== driver.id,
    );
    if (taken) throw FleetErrors.cnhTaken();
  }
}

function props(d: Driver) {
  return {
    id: d.id,
    userId: d.userId,
    fleetId: d.fleetId,
    name: d.name,
    email: d.email,
    status: d.status,
    cnhNumber: d.cnhNumber,
    cnhDue: d.cnhDue,
    vehicleIds: [...d.vehicleIds],
  };
}

function clone(d: Driver): Driver {
  return Driver.restore(props(d));
}
