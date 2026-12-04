import { isIsoDate, localDate } from '../../../shared/domain/local-date.js';
import { Email } from '../../identity/domain/email.js';
import { CnhNumber } from './cnh-number.js';
import { type DueState, dueStatus } from './due-status.js';
import { FleetErrors } from './errors.js';

const MIN_DUE = '2000-01-01';
const MAX_DUE = '2100-12-31';

export type DriverStatus = 'PENDING' | 'ACTIVE';

export interface DriverProps {
  id: string;
  userId: string;
  fleetId: string;
  name: string;
  email: string;
  status: DriverStatus;
  cnhNumber: string;
  cnhDue: string;
  vehicleIds: string[];
}

export interface DriverChanges {
  name?: string;
  cnhNumber?: string;
  cnhDue?: string;
  vehicleIds?: string[];
}

/** Perfil do motorista na frota: a conta (nome, e-mail, situação) mais a CNH e os veículos atribuídos. */
export class Driver {
  private constructor(private props: DriverProps) {}

  static invite(input: {
    id: string;
    userId: string;
    fleetId: string;
    name: string;
    email: string;
    cnhNumber: string;
    cnhDue: string;
    vehicleIds?: string[];
  }): Driver {
    return new Driver({
      id: input.id,
      userId: input.userId,
      fleetId: input.fleetId,
      name: Driver.validName(input.name),
      email: Email.create(input.email).value,
      status: 'PENDING',
      cnhNumber: CnhNumber.create(input.cnhNumber).value,
      cnhDue: Driver.validDue(input.cnhDue),
      vehicleIds: unique(input.vehicleIds ?? []),
    });
  }

  static restore(props: DriverProps): Driver {
    return new Driver({ ...props, vehicleIds: [...props.vehicleIds] });
  }

  get id() {
    return this.props.id;
  }
  get userId() {
    return this.props.userId;
  }
  get fleetId() {
    return this.props.fleetId;
  }
  get name() {
    return this.props.name;
  }
  get email() {
    return this.props.email;
  }
  get status() {
    return this.props.status;
  }
  get cnhNumber() {
    return this.props.cnhNumber;
  }
  get cnhDue() {
    return this.props.cnhDue;
  }
  get vehicleIds(): readonly string[] {
    return this.props.vehicleIds;
  }

  /** Valida tudo antes de mudar: ou aplica todas as mudanças, ou nenhuma. */
  update(changes: DriverChanges): void {
    const next = { ...this.props };
    if (changes.name !== undefined) next.name = Driver.validName(changes.name);
    if (changes.cnhNumber !== undefined) next.cnhNumber = CnhNumber.create(changes.cnhNumber).value;
    if (changes.cnhDue !== undefined) next.cnhDue = Driver.validDue(changes.cnhDue);
    if (changes.vehicleIds !== undefined) next.vehicleIds = unique(changes.vehicleIds);
    this.props = next;
  }

  cnhState(now: Date): DueState {
    return dueStatus(this.props.cnhDue, localDate(now));
  }

  assertCanResendInvite(): void {
    if (this.props.status !== 'PENDING') throw FleetErrors.driverAlreadyActive();
  }

  private static validName(raw: string): string {
    const name = raw.trim();
    if (name.length < 1 || name.length > 100) throw FleetErrors.invalidDriverName();
    return name;
  }

  private static validDue(due: string): string {
    if (!isIsoDate(due) || due < MIN_DUE || due > MAX_DUE) throw FleetErrors.invalidCnhDue();
    return due;
  }
}

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}
