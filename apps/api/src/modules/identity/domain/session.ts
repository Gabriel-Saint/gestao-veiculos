/** Janela em que uma sessão recém-rotacionada ainda pode ser renovada (duas abas ao mesmo tempo). */
export const SESSION_REPLAY_WINDOW_MS = 10_000;

export interface SessionProps {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
}

/** Sessão de renovação (refresh token). Só o hash do segredo fica guardado. */
export class Session {
  private constructor(private props: SessionProps) {}

  static start(input: {
    id: string;
    userId: string;
    tokenHash: string;
    now: Date;
    days: number;
  }): Session {
    return new Session({
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: new Date(input.now.getTime() + input.days * 86_400_000),
      revokedAt: null,
      replacedById: null,
    });
  }

  static restore(props: SessionProps): Session {
    return new Session({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get userId() {
    return this.props.userId;
  }
  get tokenHash() {
    return this.props.tokenHash;
  }
  get expiresAt() {
    return this.props.expiresAt;
  }
  get revokedAt() {
    return this.props.revokedAt;
  }
  get replacedById() {
    return this.props.replacedById;
  }

  isActive(now: Date): boolean {
    return this.props.revokedAt === null && this.props.expiresAt > now;
  }

  revoke(now: Date): void {
    if (this.props.revokedAt === null) this.props.revokedAt = now;
  }

  rotate(newSessionId: string, now: Date): void {
    this.revoke(now);
    this.props.replacedById = newSessionId;
  }

  /** Rotacionada há menos de 10 s (nunca se foi revogada por logout ou troca de senha). */
  canBeReplayed(now: Date): boolean {
    const { revokedAt, replacedById, expiresAt } = this.props;
    if (!revokedAt || !replacedById || expiresAt <= now) return false;
    return now.getTime() - revokedAt.getTime() < SESSION_REPLAY_WINDOW_MS;
  }
}
