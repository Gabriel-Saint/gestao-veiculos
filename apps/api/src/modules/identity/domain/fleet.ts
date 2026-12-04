import { IdentityErrors } from './errors.js';

/** Frota criada junto com o dono. O contexto `fleet` (003) cuida do resto. */
export class Fleet {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly ownerId: string,
  ) {}

  /** Com `name` (nome da empresa, 1–100 caracteres); sem ele, "Frota de {dono}". */
  static forOwner(id: string, owner: { id: string; name: string }, name?: string): Fleet {
    if (name === undefined) return new Fleet(id, `Frota de ${owner.name}`, owner.id);
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 100) throw IdentityErrors.invalidFleetName();
    return new Fleet(id, trimmed, owner.id);
  }
}
