import type { Role } from '../../../shared/application/actor.js';
import type { Email } from './email.js';
import { IdentityErrors } from './errors.js';

export type UserStatus = 'PENDING' | 'ACTIVE';

export interface UserProps {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  role: Role;
  status: UserStatus;
  fleetId: string | null;
}

export class User {
  private constructor(private props: UserProps) {}

  static registerOwner(input: {
    id: string;
    name: string;
    email: Email;
    passwordHash: string;
    fleetId: string;
  }): User {
    return new User({
      id: input.id,
      name: User.validName(input.name),
      email: input.email.value,
      passwordHash: input.passwordHash,
      role: 'OWNER',
      status: 'PENDING',
      fleetId: input.fleetId,
    });
  }

  static restore(props: UserProps): User {
    return new User({ ...props });
  }

  static validName(raw: string): string {
    const name = raw.trim();
    if (name.length < 1 || name.length > 100) throw IdentityErrors.invalidName();
    return name;
  }

  get id() {
    return this.props.id;
  }
  get name() {
    return this.props.name;
  }
  get email() {
    return this.props.email;
  }
  get passwordHash() {
    return this.props.passwordHash;
  }
  get role() {
    return this.props.role;
  }
  get status() {
    return this.props.status;
  }
  get fleetId() {
    return this.props.fleetId;
  }
  get isActive() {
    return this.props.status === 'ACTIVE';
  }

  activate(): void {
    this.props.status = 'ACTIVE';
  }

  changePassword(passwordHash: string): void {
    this.props.passwordHash = passwordHash;
  }
}
