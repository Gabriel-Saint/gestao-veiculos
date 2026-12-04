import { IdentityErrors } from './errors.js';

export type AuthTokenType = 'CONFIRM_EMAIL' | 'RESET_PASSWORD' | 'INVITE';

const HOUR = 3_600_000;
export const TOKEN_TTL_MS: Record<AuthTokenType, number> = {
  CONFIRM_EMAIL: 24 * HOUR,
  RESET_PASSWORD: 30 * 60_000,
  INVITE: 72 * HOUR,
};

export interface AuthTokenProps {
  id: string;
  userId: string;
  type: AuthTokenType;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

/** Token enviado por e-mail. Só o hash fica guardado; o valor puro vai no link. */
export class AuthToken {
  private constructor(private props: AuthTokenProps) {}

  static issue(input: {
    id: string;
    userId: string;
    type: AuthTokenType;
    tokenHash: string;
    now: Date;
  }): AuthToken {
    return new AuthToken({
      ...input,
      expiresAt: new Date(input.now.getTime() + TOKEN_TTL_MS[input.type]),
      usedAt: null,
    });
  }

  static restore(props: AuthTokenProps): AuthToken {
    return new AuthToken({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get userId() {
    return this.props.userId;
  }
  get type() {
    return this.props.type;
  }
  get tokenHash() {
    return this.props.tokenHash;
  }
  get expiresAt() {
    return this.props.expiresAt;
  }
  get usedAt() {
    return this.props.usedAt;
  }

  isUsable(now: Date): boolean {
    return this.props.usedAt === null && this.props.expiresAt > now;
  }

  use(now: Date): void {
    if (!this.isUsable(now)) throw IdentityErrors.invalidToken();
    this.props.usedAt = now;
  }
}
